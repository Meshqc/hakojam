// The robot: node robot/run.mjs <catalogue folder>
// Reads the last catalogue there, adds and refreshes what it can in the time it has, and writes it back.
import fs from 'node:fs'
import path from 'node:path'
import { collect } from './collect.mjs'
import { fileFor, openBrowser, photograph } from './photograph.mjs'

const DIR = path.resolve(process.argv[2] ?? 'public/catalog')
const MAX = Number(process.env.ROBOT_MAX ?? 1500) // about 150 KB of pictures each; GitHub Pages holds 1 GB
const MINUTES = Number(process.env.ROBOT_MINUTES ?? 50)
const WORKERS = Number(process.env.ROBOT_WORKERS ?? 6)
const NEW_PICTURE_AFTER = 21, TRY_AGAIN_AFTER = 7, FORGET_AFTER = 14 // days

const IMG = path.join(DIR, 'i')
fs.mkdirSync(IMG, { recursive: true })
const read = (f, or) => { try { return JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')) } catch { return or } }
const write = (f, v) => fs.writeFileSync(path.join(DIR, f), JSON.stringify(v))
const age = (day) => (day ? (Date.now() - Date.parse(day)) / 864e5 : Infinity)
const today = new Date().toISOString().slice(0, 10)

const before = new Map(read('catalog.json', { projects: [] }).projects.map((p) => [p.id.toLowerCase(), p]))
const skipped = read('skipped.json', {})

const asking = new Set(Object.entries(read('issues.json', {})).filter(([, l]) => l.some((i) => age(i.createdAt) < 365)).map(([id]) => id))
const { projects: found, issues } = await collect(MAX * 2, [...before.values()].filter((p) => age(p.seenAt ?? today) < FORGET_AFTER).map((p) => ({ ...p, seenAt: p.seenAt ?? today })), asking)
if (found.length < 100) throw new Error(`Only ${found.length} projects found; keeping the last catalogue`)
console.log(`found ${found.length} projects, ${before.size} already hung`)

const pics = new Map() // id → pictures
for (const p of found) {
  const old = before.get(p.id.toLowerCase())?.pics
  if (old && fs.existsSync(path.join(IMG, fileFor(p.id, 'card')))) pics.set(p.id, old)
}

// new projects first, in feed order, then the oldest pictures
const wanted = found.filter((p) => !pics.has(p.id) && age(skipped[p.id]) > TRY_AGAIN_AFTER)
// a project whose site didn't answer last time is tried again sooner
const due = (p, shot) => age(shot.at) > (p.homepage && !shot.page ? TRY_AGAIN_AFTER : NEW_PICTURE_AFTER)
const stale = found.filter((p) => pics.has(p.id) && due(p, pics.get(p.id))).sort((a, b) => age(pics.get(b.id).at) - age(pics.get(a.id).at))
const queue = [...wanted, ...stale]
const stop = Date.now() + MINUTES * 60_000
let taken = 0, turned = 0, next = 0

/** Is there room for it? The wall is the first MAX photographed projects in feed order, so a new one can push out the last. */
const fits = (p) => {
  let ahead = 0
  for (const q of found) {
    if (q === p) return ahead < MAX
    if (pics.has(q.id)) ahead++
  }
  return false
}

const worker = async () => {
  let browser = await openBrowser(), uses = 0
  while (next < queue.length && Date.now() < stop) {
    const p = queue[next++], isNew = !pics.has(p.id)
    if (!fits(p)) continue
    if (++uses > 40 || !browser.isConnected()) { await browser.close().catch(() => {}); browser = await openBrowser(); uses = 1 } // a fresh browser now and then keeps memory low
    let timer
    const shot = await Promise.race([
      photograph(browser, p, IMG, pics.get(p.id)).catch(() => null),
      new Promise((r) => { timer = setTimeout(r, 90_000, 'slow') }),
    ])
    clearTimeout(timer)
    if (shot === 'slow') { await browser.close().catch(() => {}) }
    if (shot && shot !== 'slow') { pics.set(p.id, shot); delete skipped[p.id]; taken++ }
    else if (isNew) { skipped[p.id] = today; turned++ }
    else pics.get(p.id).at = today // it is down today: keep the picture we have
    if ((taken + turned) % 50 === 0) console.log(`${taken} photographed, ${turned} had nothing to show`)
  }
  await browser.close().catch(() => {})
}
await Promise.all(Array.from({ length: WORKERS }, worker))

const projects = found.filter((p) => pics.has(p.id)).slice(0, MAX).map((p) => {
  const { https, ...shot } = pics.get(p.id)
  // a browser won't frame an http page inside our https one, so use the secure address the robot ended up on
  return { ...p, openIssues: undefined, homepage: https ?? p.homepage, pics: { ...shot, ...(https && { https }) } }
})
const ids = new Set(projects.map((p) => p.id))
const keep = new Set(projects.flatMap((p) => ['card', ...(p.pics.page ? ['page'] : []), ...(p.pics.phone ? ['phone'] : [])].map((k) => fileFor(p.id, k))))
for (const f of fs.readdirSync(IMG)) if (!keep.has(f)) fs.rmSync(path.join(IMG, f))

write('catalog.json', { builtAt: new Date().toISOString(), projects })
write('issues.json', Object.fromEntries(Object.entries(issues).filter(([id]) => ids.has(id))))
write('skipped.json', Object.fromEntries(Object.entries(skipped).filter(([, d]) => age(d) < 30)))
const size = fs.readdirSync(IMG).reduce((s, f) => s + fs.statSync(path.join(IMG, f)).size, 0)
console.log(`${projects.length} on the wall: ${taken} photographed now, ${turned} skipped, ${projects.filter((p) => p.pics.embed).length} run live here, ${(size / 1e6).toFixed(0)} MB of pictures`)
process.exit(0)
