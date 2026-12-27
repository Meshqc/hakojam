// Finds projects worth hanging: a few dozen GitHub searches, then one GraphQL pass for fresh numbers and beginner issues.
import { NOT_FOR_THE_WALL, fromApi, inferTags, looksLikeProduct } from '../src/github.ts'
import { SEED_PROJECTS } from '../src/seed.ts'

const TOKEN = process.env.GITHUB_TOKEN
const HEADERS = { Accept: 'application/vnd.github+json', 'User-Agent': 'hakojam-robot', ...(TOKEN && { Authorization: `Bearer ${TOKEN}` }) }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const ago = (days) => new Date(Date.now() - days * 864e5).toISOString().slice(0, 10)

/** [search, pages of 100, sort]. Mixed round-robin, so the feed alternates between famous, rising and brand new. */
const STREAMS = [
  [`stars:>4000 pushed:>${ago(60)}`, 6],
  [`created:>${ago(45)} stars:>150`, 3],
  [`stars:700..4000 pushed:>${ago(30)}`, 4],
  [`created:>${ago(10)} stars:>20`, 3],
  [`created:>${ago(365)} stars:>300`, 5],
  [`topic:self-hosted stars:>300`, 4],
  [`topic:ai stars:>300 pushed:>${ago(60)}`, 4],
  [`topic:nextjs stars:>300 pushed:>${ago(90)}`, 3],
  [`topic:game stars:>200`, 3],
  [`topic:macos stars:>300`, 3],
  [`topic:design stars:>200`, 3],
  [`topic:productivity stars:>200`, 3],
  [`topic:music stars:>200`, 2],
  [`topic:visualization stars:>300`, 2],
  [`topic:3d stars:>200`, 2],
  // small projects asking for help: they get their own share of the wall (see `keep` in collect)
  [`good-first-issues:>2 stars:50..1000 pushed:>${ago(30)}`, 3, 'updated'],
  [`help-wanted-issues:>1 stars:50..1000 pushed:>${ago(30)}`, 3, 'updated'],
]

async function search(q, page, sort = 'stars') {
  const url = `https://api.github.com/search/repositories?q=${encodeURIComponent(q + ' archived:false')}&sort=${sort}&order=desc&per_page=100&page=${page}`
  for (let tries = 0; tries < 4; tries++) {
    const r = await fetch(url, { headers: HEADERS })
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
const worthALook = (p) => looksLikeProduct(p.homepage ? p : { ...p, homepage: 'https://none.example' })

/** `hung` are projects already on the wall: they are looked up again even if today's searches missed them.
 * `asking` are the ids of those with a recent open task. */
export async function collect(limit, hung = [], asking = new Set()) {
  const streams = await Promise.all(
    STREAMS.map(async ([q, pages, sort], i) => {
      await sleep(i * 150)
      const out = []
      for (let n = 1; n <= pages; n++) {
        const items = await search(q, n, sort)
        out.push(...items)
        if (items.length < 100) break
      }
      return out.map((r) => ({ ...fromApi(r), createdAt: r.created_at }))
    }),
  )
  // "recently updated" changes by the hour, so small projects already hung go first in their share while they still ask for help
  const keep = hung.filter((p) => asking.has(p.id) && p.stars < 1000 && p.pushedAt > ago(30))
  const share = STREAMS.flatMap(([, , sort], i) => (sort === 'updated' ? [i] : []))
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
      else if (NOT_FOR_THE_WALL.test([now.name, now.description, ...now.topics].join(' '))) return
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
