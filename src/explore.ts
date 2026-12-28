import { GOAL_NAMES, GOOD, goalsFor, isPlumbing, says, scoreOf, type Goal } from './goals.ts'
import { CATEGORIES, placesFor, wordsFor, type Place } from './topics.ts'
import type { Project } from './types'

/* ---------- what we worked out about a project, once ---------- */

type Facts = { goals: Goal[]; places: Place[]; good: boolean; plumbing: boolean }
const known = new WeakMap<Project, Facts>()
export function about(p: Project): Facts {
  let f = known.get(p)
  if (!f) known.set(p, (f = { goals: goalsFor(p), places: placesFor(p), good: scoreOf(p) >= GOOD, plumbing: isPlumbing(p) }))
  return f
}

export type Filter = { category: string | null; topic: string | null }
export const fits = (p: Project, f: Filter) => !f.category || about(p).places.some((x) => x.category === f.category && (!f.topic || x.topic === f.topic))

/** A topic needs this many projects before it is worth a button. The robot fills the others over time. */
const ENOUGH = 3
export type Shelf = { name: string; count: number; topics: { name: string; count: number }[] }
/** The whole map with how many projects each part holds. */
export function shelves(all: Project[]): Shelf[] {
  const n = new Map<string, number>()
  const add = (k: string) => n.set(k, (n.get(k) ?? 0) + 1)
  for (const p of all) {
    const { places } = about(p)
    for (const c of new Set(places.map((x) => x.category))) add(c)
    for (const x of places) if (x.topic) add(`${x.category}/${x.topic}`)
  }
  return CATEGORIES.map((c) => ({
    name: c.name, count: n.get(c.name) ?? 0,
    topics: c.topics.map((t) => ({ name: t.name, count: n.get(`${c.name}/${t.name}`) ?? 0 })).filter((t) => t.count >= ENOUGH),
  }))
}

/* ---------- three ways to order the wall ---------- */

export const SORTS = { mixed: 'Mixed', stars: 'Most starred', gems: 'Hidden gems' } as const
export type Sort = keyof typeof SORTS

const FAMOUS = 5000
const stars = (p: Project) => p.stars ?? 0
const isGem = (p: Project) => about(p).good && stars(p) >= 200 && stars(p) <= 3000

/** The same project and visit always land in the same place; a new visit deals a new hand. */
function dealt(id: string, visit: number): number {
  let h = visit | 0
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619)
  h = Math.imul(h ^ (h >>> 15), 2246822507)
  return (h ^ (h >>> 13)) >>> 0
}
const shuffled = (list: Project[], visit: number) => list.map((p) => [dealt(p.id, visit), p] as const).sort((a, b) => a[0] - b[0]).map(([, p]) => p)

/** Goals take turns, and within each goal a famous project is followed by one you probably haven't met. */
function takeTurns(list: Project[], visit: number): Project[] {
  const lanes = new Map<string, Project[]>()
  for (const p of shuffled(list, visit)) {
    const lane = about(p).goals[0] ?? 'Something else'
    lanes.set(lane, [...(lanes.get(lane) ?? []), p])
  }
  const queues = [...lanes].map(([lane, all]) => {
    const famous = all.filter((p) => stars(p) > FAMOUS), quiet = all.filter((p) => stars(p) <= FAMOUS)
    const startQuiet = dealt(lane, visit) % 2
    return Array.from({ length: Math.max(famous.length, quiet.length) }, (_, i) => (startQuiet ? [quiet[i], famous[i]] : [famous[i], quiet[i]])).flat().filter(Boolean)
  })
  const out: Project[] = []
  for (let i = 0; out.length < list.length; i++) for (const q of queues) if (q[i]) out.push(q[i])
  return out
}

export function arrange(list: Project[], sort: Sort, visit: number): Project[] {
  if (sort === 'stars') return [...list].sort((a, b) => stars(b) - stars(a))
  if (sort === 'gems') return takeTurns(list.filter(isGem), visit)
  // the ones worth stopping for come first; the rest follow, so nothing is out of reach
  return [...takeTurns(list.filter((p) => about(p).good), visit), ...takeTurns(list.filter((p) => !about(p).good), visit)]
}

/* ---------- surprise me ---------- */

/** Good projects only, unless there are none: the favourites shown when the collection is missing have no pictures to score by. */
const goodOnes = (all: Project[]) => (all.some((p) => about(p).good) ? all.filter((p) => about(p).good) : all)

/** `n` good projects from as many different goals as possible, skipping ones already dealt until everything has been. */
export function surprise(all: Project[], seen: Set<string>, n = 12, roll: () => number = Math.random): Project[] {
  const good = goodOnes(all).filter((p) => about(p).goals.length)
  if (good.filter((p) => !seen.has(p.id)).length < Math.min(n, good.length)) for (const p of good) seen.delete(p.id)
  const lanes = GOAL_NAMES.map((g) => good.filter((p) => about(p).goals[0] === g && !seen.has(p.id)))
    .map((l) => [roll(), l] as const).sort((a, b) => a[0] - b[0]).map(([, l]) => l)
  const out: Project[] = []
  while (out.length < n && lanes.some((l) => l.length))
    for (const l of lanes) if (l.length && out.length < n) out.push(...l.splice(Math.floor(roll() * l.length), 1))
  for (const p of out) seen.add(p.id)
  return out
}

/* ---------- ideas: ways in for people who don't think in categories ---------- */

const has = (p: Project, topics: RegExp, words: RegExp) => p.topics.some((t) => topics.test(t)) || words.test(`${p.pitch ?? ''} ${p.description}`)

/** An idea gathers topics from anywhere on the map, or has a rule of its own. Nothing is filed by hand. */
export type Idea = { group: string; name: string; line: string; topics?: string[]; has?: (p: Project) => boolean }
export const IDEAS: Idea[] = [
  { group: 'Make something', name: 'Make a track of my own', line: 'Synths, sheet music and editors to play with.', topics: ['Make music'] },
  { group: 'Make something', name: 'Edit a video worth sharing', line: 'Record it, cut it, and make it move.', topics: ['Video editing', 'Screen recording & screenshots', 'Animation & motion'] },
  { group: 'Make something', name: 'Draw, doodle or touch up a photo', line: 'Canvases, pixel art and photo editors.', topics: ['Drawing & whiteboards', 'Photo editing', 'Pixel & code art', 'AI pictures'] },
  { group: 'Make something', name: 'Shape something in 3D', line: 'Model it, look around it, maybe print it.', topics: ['3D models & printing'] },
  { group: 'Make something', name: 'Build my own game', line: 'Engines and editors to start from.', topics: ['Game engines'] },
  { group: 'Make something', name: 'Put an idea on the web', line: 'A site, a blog, or a first design for one.', topics: ['Websites & blogs', 'App & website design', 'Forms & surveys', 'Online shops'] },
  { group: 'Unwind', name: 'Play something tonight', line: 'Games you can start right now, all free.', has: (p) => about(p).places.some((x) => x.category === 'Games' && x.topic) },
  { group: 'Unwind', name: 'Fill the room with music', line: 'Players for the songs you own or stream.', topics: ['Music players', 'Spotify, YouTube & Apple Music'] },
  { group: 'Unwind', name: 'Watch or read something good', line: 'Films, comics, books and feeds.', topics: ['Movies & TV', 'Video players', 'Books & comics', 'News & feeds', 'Photo albums'] },
  { group: 'Get sorted', name: 'Get my head in order', line: 'Notes, to-dos and calendars that stay out of the way.', topics: ['Notes & journals', 'To-dos & habits', 'Calendars & time', 'Bookmarks & clipboard'] },
  { group: 'Get sorted', name: 'Know where my money goes', line: 'Budgets, subscriptions and savings.', topics: ['Budgets & spending', 'Stocks & crypto', 'Invoices & payments'] },
  { group: 'Get sorted', name: 'Run something with other people', line: 'Boards, customers and posts for a small team.', topics: ['Projects & boards', 'Customers & support', 'Marketing & social posts', 'Team chat & video calls', 'Documents, PDFs & office'] },
  { group: 'Get sorted', name: 'Look after my home', line: 'Lights, cameras, dinner and photos, run from a box you own.', topics: ['Smart home & cameras', 'Food & recipes', 'Home servers'] },
  { group: 'Get curious', name: 'See how something works', line: 'Explained with pictures you can poke at.', topics: ['Explain & visualize', 'Lessons & tutors', 'Space & nature', 'Math & science tools'] },
  { group: 'Get curious', name: 'Find the story in some data', line: 'Turn a spreadsheet into something you can see.', topics: ['Dashboards & reports', 'Explore a dataset', 'Make a chart', 'Maps & places'] },
  { group: 'Get curious', name: 'Try AI on my own computer', line: 'Models and assistants that run at home.', topics: ['AI on your own computer'] },
  { group: 'Take back control', name: 'Replace an app I pay for', line: 'Free and open versions of things that usually send a bill.', has: (p) => has(p, /-alternative$/, /\balternatives?\b|\breplace(ment|s)?\b|\byour own (netflix|google|spotify)|\binstead of paying|\bopen[- ]source (calendly|airtable|notion|figma)/i) },
  { group: 'Take back control', name: 'Keep my things to myself', line: 'Works on your own device, without handing your life to a company.', has: (p) => has(p, /^(local-first|privacy|offline-first|offline|end-to-end-encryption|privacy-first)$/, /\b(local-first|privacy|private|offline|no (account|cloud|tracking)|stays? on your|without cookies|encrypted)\b/i) },
  { group: 'Take back control', name: 'Make my computer nicer', line: 'Small helpers and good looks for Mac and Windows.', topics: ['Mac helpers', 'Windows helpers', 'Launchers & window managers', 'Make it look nice'] },
  { group: 'Take back control', name: 'Try something without installing it', line: 'Open one in your browser and start playing with it.', has: (p) => !!p.pics?.embed && has(p, /^(web-?app|browser-game|webapp|html5|online|playground)$/, /\b(in|from) (the|your|a) browser\b|\bin-browser\b|\bbrowser[- ](based|game)|\bonline\b|\bweb[- ]?(app|based|interface)\b|\bwebsite\b/i) },
]
export function forIdea(all: Project[], name: string, visit: number): Project[] {
  const idea = IDEAS.find((i) => i.name === name)
  if (!idea) return []
  // topics for builders, such as game engines, are full of parts on purpose
  const parts = CATEGORIES.some((c) => c.name === 'Build software' && c.topics.some((t) => idea.topics?.includes(t.name)))
  return takeTurns((parts ? all : goodOnes(all).filter((p) => !about(p).plumbing)).filter((p) => (idea.has ? idea.has(p) : about(p).places.some((x) => idea.topics!.includes(x.topic)))), visit)
}

/** The museum's walls: every idea takes a turn, so one walk shows a bit of everything. Products that run inside a frame hang first. */
export function forMuseum(all: Project[], visit: number, n: number): Project[] {
  const lanes = IDEAS.map((i) => forIdea(all, i.name, visit).sort((a, b) => Number(!!b.pics?.embed) - Number(!!a.pics?.embed)))
  const out = new Set<Project>()
  for (let i = 0; out.size < n && lanes.some((l) => i < l.length); i++) for (const l of lanes) if (l[i] && out.size < n) out.add(l[i])
  return [...out]
}

/* ---------- an idea in your own words ---------- */

const SMALL_TALK = new Set('a about all an and any anything app apps are as at be better but by can could do does easy find for free from fun get give go good have help how i idea ideas if in into is it its just kind like little looking make making maybe me more my new nice not of on one or our out own plan project projects really some someone something software start stuff that the their them there these thing things this to tool tools track try up use using want was way we what when where which who will with without would you your'.split(' '))
const stem = (w: string) => (w.length > 5 ? w.replace(/(ing|ies|ed|s)$/, '') : w.length > 3 ? w.replace(/s$/, '') : w)
/** The word itself or a close form of it: "cook" finds cooking and cooks, but not cookies. */
const sameWord = (w: string) => (/^[a-z0-9]+$/.test(w) ? new RegExp(`(^|[^a-z0-9])${w}(e|y|s|es|ies|ed|ing)?(?![a-z0-9])`, 'i') : new RegExp(w, 'iu'))

/** Plain word matching, no AI: find the topics an idea points to, then the projects in them that echo its words. */
export function think(all: Project[], idea: string): { topics: Place[]; found: Project[] } {
  const typed = idea.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []
  const words = [...new Set((typed.filter((w) => !SMALL_TALK.has(w)).length ? typed.filter((w) => !SMALL_TALK.has(w)) : typed).map(stem))].filter((w) => w.length > 1)
  if (!words.length) return { topics: [], found: [] }
  const matchers = words.map(sameWord)
  const ranked = CATEGORIES.flatMap((c) => c.topics.map((t) => {
    const about = wordsFor(t)
    return { category: c.name, topic: t.name, words: t.words, n: matchers.filter((m) => m.test(about)).length + matchers.filter((m) => m.test(t.name)).length / 2 }
  })).filter((t) => t.n).sort((a, b) => b.n - a.n)
  const topics = ranked.filter((t) => t.n >= ranked[0].n - 0.5).slice(0, 5)
  const read = all.map((p) => `${says(p)} ${p.topics.join(' ')}`)
  // a rare word says more than a common one
  const weight = matchers.map((m) => { const n = read.filter((t) => m.test(t)).length; return Math.log((all.length + 1) / (n + 1)) })
  const most = weight.reduce((a, b) => a + b, 0)
  const found = all.map((p, i) => {
    const echo = matchers.reduce((sum, m, k) => sum + (m.test(read[i]) ? weight[k] : 0), 0) / (most || 1)
    const place = topics.find((t) => about(p).places.some((x) => x.topic === t.topic && x.category === t.category))
    // one that says so itself comes before one that only carries the label
    const score = echo + (place ? (place.words?.test(says(p)) ? 0.8 : 0.5) * (place.n / topics[0].n) : 0)
    return { p, score, rank: score + (about(p).good ? 0.25 : 0) + Math.log10((p.stars ?? 0) + 1) / 40 }
  }).filter((x) => x.score >= 0.45).sort((a, b) => b.rank - a.rank)
  return { topics: topics.map(({ category, topic }) => ({ category, topic })), found: found.slice(0, 60).map((x) => x.p) }
}
