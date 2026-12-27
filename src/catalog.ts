import { HIDDEN } from './goals'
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
  list = list.filter((p) => !HIDDEN.has(p.id))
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
/** In the museum's workshop, what a request looks like says what kind it is. */
export type Piece = 'bird' | 'cart' | 'boat'
export type Job = Task & { piece: Piece }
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

/** What each piece means, in words, and the colour that goes with it. */
export const PIECES: Record<Piece, { label: string; color: string }> = {
  bird: { label: 'Good first fix', color: '#2c7a4b' }, cart: { label: 'Regular job', color: '#28689c' }, boat: { label: 'Waiting a while', color: '#a0560c' },
}

/** A request's title without the filing marks: "[Bug]: fix(ui): `Save` is hidden" becomes "Save is hidden". */
export function tidy(title: string): string {
  let t = title.replace(/`/g, '').trim(), was
  do {
    was = t
    t = t.replace(/^(\[[^\]]*\]|【[^】]*】|[\p{Extended_Pictographic}\uFE0F\u200D]+)[\s:：·-]*/u, '')
      .replace(/^(feat|fix|chore|docs?|test|refactor|perf|build|ci|style|i18n)(\([^)]*\))?!?:\s*/i, '')
      .replace(/^(bug|bug report|feature|feature request|enhancement|help wanted|good first issue|request)\s*[:：]\s*/i, '')
  } while (t !== was)
  return t.length < 4 ? title.trim() : t[0].toUpperCase() + t.slice(1)
}
/** Written in another language than the site: other alphabets, or a title full of accents. */
const elsewhere = (t: string) => /(?!\p{Script=Latin})\p{L}/u.test(t) || new Set(t.normalize('NFD').match(/[a-z][\u0300-\u036f]/gi)).size > 1

const ROOM_FOR: Record<Piece, number> = { bird: 12, cart: 8, boat: 4 }
/** Free requests for the workshop, one per project: birds are good first fixes, carts regular jobs, boats have waited two months or more. */
export function jobs(tasks: Task[]): Job[] {
  const out: Record<Piece, Job[]> = { bird: [], cart: [], boat: [] }, had = new Set<string>()
  // titles most visitors here can read come first; the rest fill any room left (Lend a hand's own page always lists them all)
  for (const t of [...tasks.filter((t) => !elsewhere(t.issue.title)), ...tasks.filter((t) => elsewhere(t.issue.title))]) {
    // notes that a project's own robots file for themselves aren't asking anybody for help
    if (had.has(t.p.id) || !isFree(t.issue) || /^\W*(ci|auto|bot|nightly)\b/i.test(t.issue.title)) continue
    const piece = isForBeginners(t.issue) ? 'bird' : Date.now() - Date.parse(t.issue.createdAt) > 60 * DAY ? 'boat' : 'cart'
    if (out[piece].length >= ROOM_FOR[piece]) continue
    had.add(t.p.id)
    out[piece].push({ ...t, piece })
  }
  return [...out.bird, ...out.cart, ...out.boat]
}
