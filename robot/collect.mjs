// Finds projects worth hanging: about 300 GitHub searches (some ten minutes), then one GraphQL pass for fresh numbers and beginner issues.
import { NOT_FOR_THE_WALL, fromApi, inferTags, looksLikeProduct } from '../src/github.ts'
import { HIDDEN } from '../src/goals.ts'
import { SEED_PROJECTS } from '../src/seed.ts'
import { CATEGORIES, placesFor } from '../src/topics.ts'

const TOKEN = process.env.GITHUB_TOKEN
const HEADERS = { Accept: 'application/vnd.github+json', 'User-Agent': 'hakojam-robot', ...(TOKEN && { Authorization: `Bearer ${TOKEN}` }) }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const ago = (days) => new Date(Date.now() - days * 864e5).toISOString().slice(0, 10)

/** How well known a project is. Every topic is searched at each level, or the famous ones would take every place. */
const LEVELS = ['>5000', '1000..5000', '200..999']

/** Each stream is a list of [search, pages of 100, sort]; the wall takes one project from each stream in turn, so no category
 * and no level crowds out the others. Nobody picks projects by hand, and it doesn't matter when they were made. */
const STREAMS = [
  ...LEVELS.flatMap((level) => CATEGORIES.map((c) => ({
    category: c.name, searches: c.topics.map((t) => [`topic:${t.tags[0]} stars:${level}`, 1]),
  }))),
  // small projects asking for help: they get their own share of the wall (see `keep` in collect)
  { asks: true, searches: [[`good-first-issues:>2 stars:50..1000 pushed:>${ago(30)}`, 3, 'updated']] },
  { asks: true, searches: [[`help-wanted-issues:>1 stars:50..1000 pushed:>${ago(30)}`, 3, 'updated']] },
]

/** When GitHub says we've used up this minute's searches, everyone waits for the next one. */
let pausedUntil = 0
async function search(q, page, sort = 'stars') {
  const url = `https://api.github.com/search/repositories?q=${encodeURIComponent(q + ' archived:false')}&sort=${sort}&order=desc&per_page=100&page=${page}`
  for (let tries = 0; tries < 6; tries++) {
    while (Date.now() < pausedUntil) await sleep(pausedUntil - Date.now())
    const r = await fetch(url, { headers: HEADERS })
    if (r.headers.get('x-ratelimit-remaining') === '0') pausedUntil = Math.min(Number(r.headers.get('x-ratelimit-reset')) * 1000 + 1000, Date.now() + 70_000)
    if (r.ok) return (await r.json()).items
    if (r.status >= 500) { await sleep(5000); continue }
    if (r.status !== 403 && r.status !== 429) throw new Error(`GitHub search ${r.status}: ${q}`)
    const wait = Number(r.headers.get('retry-after')) || Math.max(1, Number(r.headers.get('x-ratelimit-reset')) - Date.now() / 1000 + 1)
    await sleep(Math.min(wait, 70) * 1000)
  }
  throw new Error(`GitHub search kept failing: ${q}`)
}

const ASKS = /good.?first|help.?wanted|first.?timer|beginner|easy|starter/i

/** Without a website it can still hang if its README has a picture; the photographer decides that. */
const worthALook = (p) => !HIDDEN.has(p.id) && looksLikeProduct(p.homepage ? p : { ...p, homepage: 'https://none.example' })

/** `hung` are projects already on the wall: they are looked up again even if today's searches missed them.
 * `asking` are the ids of those with a recent open task. */
export async function collect(limit, hung = [], asking = new Set()) {
  const jobs = STREAMS.flatMap((s) => (s.found = s.searches.map(() => [])) && s.searches.map((_, n) => [s, n]))
  const searcher = async () => {
    for (let job; (job = jobs.shift()); ) {
      const [s, n] = job, [q, pages, sort] = s.searches[n]
      for (let page = 1; page <= pages; page++) {
        const items = await search(q, page, sort)
        s.found[n].push(...items.map((r) => ({ ...fromApi(r), createdAt: r.created_at })))
        if (items.length < 100) break
      }
    }
  }
  await Promise.all([searcher(), searcher(), searcher(), searcher()])
  // within a category its topics take turns, and a project has to really belong there, not just carry the label
  const streams = STREAMS.map(({ category, found }) => {
    const all = []
    for (let i = 0; found.some((l) => i < l.length); i++) all.push(...found.flatMap((l) => l[i] ?? []))
    return category ? all.filter((p) => placesFor(p).some((x) => x.category === category)) : all
  })
  // "recently updated" changes by the hour, so small projects already hung go first in their share while they still ask for help
  const keep = hung.filter((p) => asking.has(p.id) && p.stars < 1000 && p.pushedAt > ago(30))
  const share = STREAMS.flatMap(({ asks }, i) => (asks ? [i] : []))
  share.forEach((s, n) => { streams[s] = [...keep.filter((_, k) => k % share.length === n), ...streams[s]] })
  const seeds = new Map(SEED_PROJECTS.map((p) => [p.id.toLowerCase(), p]))
  const list = new Map(seeds)
  for (let i = 0; list.size < limit && streams.some((s) => i < s.length); i++)
    for (const s of streams) {
      const p = s[i]
      if (p && list.size < limit && !list.has(p.id.toLowerCase()) && worthALook(p)) list.set(p.id.toLowerCase(), { ...p, tags: inferTags(p) })
    }
  const found = new Set(list.keys())
  for (const p of hung) if (!list.has(p.id.toLowerCase())) list.set(p.id.toLowerCase(), p)
  return refresh([...list.values()], seeds, found)
}

/** Current numbers and up to six beginner-friendly issues for every project, 40 projects per request, four requests at a time. */
async function refresh(list, seeds, found) {
  const today = new Date().toISOString().slice(0, 10)
  const issues = {}
  const parts = []
  for (let i = 0; i < list.length; i += 40) parts.push(list.slice(i, i + 40))
  const done = parts.map(() => [])
  let next = 0
  const worker = async () => { while (next < parts.length) { const n = next++; await batch(parts[n], done[n]) } }
  const batch = async (part, out) => {
    const query = `{${part.map((p, k) => `r${k}: repository(owner:${JSON.stringify(p.owner)}, name:${JSON.stringify(p.name)}){...R}`).join('\n')}}
      fragment R on Repository { nameWithOwner name owner{login avatarUrl} description homepageUrl isArchived stargazerCount forkCount createdAt pushedAt
        primaryLanguage{name} licenseInfo{spdxId} repositoryTopics(first:12){nodes{topic{name}}}
        issues(first:6, states:OPEN, labels:["good first issue","help wanted"], orderBy:{field:CREATED_AT,direction:DESC}){nodes{number title url createdAt comments{totalCount} labels(first:20){nodes{name}} assignees{totalCount} closedByPullRequestsReferences(first:1){totalCount}}} }`
    let data, errors
    for (let tries = 0; tries < 3 && !data; tries++) {
      const r = await fetch('https://api.github.com/graphql', { method: 'POST', headers: HEADERS, body: JSON.stringify({ query }) }).catch(() => null)
      ;({ data, errors } = r?.ok ? await r.json().catch(() => ({})) : {})
      if (!data) await sleep(3000 * (tries + 1))
    }
    part.forEach((p, k) => {
      const r = data?.[`r${k}`]
      const seenAt = found.has(p.id.toLowerCase()) ? today : p.seenAt
      const gone = errors?.some((e) => e.type === 'NOT_FOUND' && e.path?.[0] === `r${k}`)
      if (!r && !gone) return out.push({ ...p, seenAt }) // GitHub hiccup: keep what we know
      if (gone || r.isArchived) return
      const fresh = fromApi({
        full_name: r.nameWithOwner, owner: { login: r.owner.login, avatar_url: r.owner.avatarUrl }, name: r.name, description: r.description, homepage: r.homepageUrl,
        stargazers_count: r.stargazerCount, forks_count: r.forkCount, language: r.primaryLanguage?.name,
        license: { spdx_id: r.licenseInfo?.spdxId }, topics: r.repositoryTopics.nodes.map((n) => n.topic.name), pushed_at: r.pushedAt,
      })
      const seed = seeds.get(p.id.toLowerCase())
      const now = { ...fresh, seenAt, createdAt: r.createdAt, tags: seed?.tags ?? inferTags(fresh) }
      if (seed) Object.assign(now, { pitch: seed.pitch, homepage: seed.homepage, pick: true })
      else if (HIDDEN.has(now.id) || NOT_FOR_THE_WALL.test([now.name, now.description, ...now.topics].join(' '))) return
      out.push(now)
      if (r.issues.nodes.length)
        issues[now.id] = r.issues.nodes.map((n) => ({
          number: n.number, title: n.title, url: n.url, createdAt: n.createdAt, comments: n.comments.totalCount, taken: n.assignees.totalCount > 0, prs: n.closedByPullRequestsReferences.totalCount,
          labels: n.labels.nodes.map((l) => l.name).sort((a, b) => ASKS.test(b) - ASKS.test(a)).slice(0, 3), // the ones that ask for help first
        }))
    })
  }
  await Promise.all([worker(), worker(), worker(), worker()])
  const out = done.flat() // same order as the searches
  // a renamed project can arrive under both names
  const seen = new Set()
  return { projects: out.filter((p) => !seen.has(p.id.toLowerCase()) && seen.add(p.id.toLowerCase())), issues }
}
