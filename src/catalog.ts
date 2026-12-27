import type { Issue, Project } from './types'

/**
 * The collection: projects the robot (robot/) already found, photographed and tested.
 * It is plain files next to the site, so browsing never touches GitHub's rate limit.
 */
const LIVE = 'https://meshqc.github.io/hakojam/catalog/'
let base = `${import.meta.env.BASE_URL}catalog/`
let byId = new Map<string, Project>()

export async function loadCatalog(): Promise<Project[]> {
  const get = async () => {
    const r = await fetch(`${base}catalog.json`)
    if (!r.ok) throw new Error(`catalogue ${r.status}`)
    return ((await r.json()) as { projects: Project[] }).projects
  }
  let list: Project[]
  try {
    list = await get()
  } catch (e) {
    // a fresh checkout has no pictures of its own: borrow the live site's
    if (!import.meta.env.DEV) throw e
    base = LIVE
    list = await get()
  }
  byId = new Map(list.map((p) => [p.id.toLowerCase(), p]))
  return list
}

export const inCatalog = (id: string) => byId.get(id.toLowerCase())

/** A picture the robot took: the feed card, the whole page, or the page on a phone. */
export function picture(p: Project, kind: 'card' | 'page' | 'phone'): string | undefined {
  if (!p.pics || (kind !== 'card' && !p.pics[kind])) return undefined
  return `${base}i/${p.id.replace('/', '__').toLowerCase()}-${kind}.webp?${p.pics.at}`
}

const DAY = 86_400_000

let issues: Promise<Record<string, Issue[]>> | undefined
/** Open requests for help, by project. */
export function allIssues(): Promise<Record<string, Issue[]>> {
  issues ??= fetch(`${base}issues.json`)
    .then((r) => {
      if (!r.ok) throw new Error(`issues ${r.status}`)
      return r.json()
    })
    .catch((e) => {
      issues = undefined // so the next visit tries again
      throw e
    })
  return issues
}
export const catalogIssues = async (id: string): Promise<Issue[]> => (await allIssues())[id] ?? []

export type Task = { p: Project; issue: Issue }
export const isFree = (i: Issue) => !i.taken && !i.prs
export const isForBeginners = (i: Issue) => i.labels.some((l) => /good.?first|first.?timer|beginner|easy|starter/i.test(l))

/** Tasks from the last year, newest first, without letting one busy project fill the page. */
export function openTasks(all: Project[], byProject: Record<string, Issue[]>): Task[] {
  const out: [number, Task][] = []
  for (const p of all)
    (byProject[p.id] ?? [])
      .map((issue) => ({ issue, days: (Date.now() - Date.parse(issue.createdAt)) / DAY }))
      .filter((t) => t.days < 365)
      .sort((a, b) => a.days - b.days)
      .forEach((t, nth) => out.push([t.days + nth * 15, { p, issue: t.issue }]))
  return out.sort((a, b) => a[0] - b[0]).map(([, t]) => t)
}

const age = (p: Project) => (p.createdAt ? (Date.now() - Date.parse(p.createdAt)) / DAY : Infinity)
const byStars = (a: Project, b: Project) => (b.stars ?? 0) - (a.stars ?? 0)
export const trending = (all: Project[]) => all.filter((p) => age(p) < 46 && (p.stars ?? 0) > 150).sort(byStars)
export const fresh = (all: Project[]) => all.filter((p) => age(p) < 11).sort(byStars)

/** Every word has to appear somewhere; names count most, then topics, then the description. */
export function searchCatalog(all: Project[], q: string): Project[] {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean)
  const hits: [number, Project][] = []
  for (const p of all) {
    const name = p.name.toLowerCase(), topics = [...p.topics, ...(p.tags ?? [])].join(' ').toLowerCase()
    const text = `${p.owner} ${p.pitch ?? ''} ${p.description}`.toLowerCase()
    let score = 0
    for (const w of words) {
      const s = (name.includes(w) ? 6 : 0) + (topics.includes(w) ? 3 : 0) + (text.includes(w) ? 2 : 0)
      if (!s) { score = 0; break }
      score += s
    }
    if (name.replace(/[-_.]/g, ' ') === words.join(' ').replace(/[-_.]/g, ' ')) score += 6 // exactly what was typed
    if (score) hits.push([score + Math.log10((p.stars ?? 0) + 1) / 2, p])
  }
  return hits.sort((a, b) => b[0] - a[0]).map(([, p]) => p)
}
