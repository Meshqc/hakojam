import type { Issue, Project } from './types'

/**
 * The collection: projects the robot (robot/) already found, photographed and tested.
 * It is plain files next to the site, so browsing never touches GitHub's rate limit.
 */
const LIVE = 'https://meshqc.github.io/meshfeed/catalog/'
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

let issues: Promise<Record<string, Issue[]>> | undefined
export async function catalogIssues(id: string): Promise<Issue[]> {
  issues ??= fetch(`${base}issues.json`).then((r) => {
    if (!r.ok) throw new Error(`issues ${r.status}`)
    return r.json()
  })
  try {
    return (await issues)[id] ?? []
  } catch (e) {
    issues = undefined
    throw e
  }
}

const DAY = 86_400_000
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
