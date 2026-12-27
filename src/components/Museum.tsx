import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { catalogIssues, isFree } from '../catalog'
import { avatar } from '../github'
import { MuseumEngine } from '../museum/engine'
import type { MoodName } from '../museum/moods'
import '../museum/museum.css'
import { useSocial } from '../social'
import type { Issue, Project } from '../types'
import { compact, hostOf, timeAgo } from '../util'
import { Bookmark, Chat, Chevron, Close, External, Heart, Play, Star } from './Icons'

export type Exhibit = 'picks' | 'foryou' | 'trending' | 'fresh' | 'help'
const EXHIBITS: { key: Exhibit; label: string; line: string; mood: MoodName }[] = [
  { key: 'picks', label: 'Curator’s picks', line: 'Twenty-four favourites, hung in the afternoon sun', mood: 'golden' },
  { key: 'foryou', label: 'For you', line: 'Hung around what you like and save', mood: 'night' },
  { key: 'trending', label: 'Trending', line: 'What everyone is starring at dusk', mood: 'dusk' },
  { key: 'fresh', label: 'Fresh this week', line: 'New work, still drying in the morning light', mood: 'morning' },
  { key: 'help', label: 'Lend a hand', line: 'Walk up to a painting to see what its makers need', mood: 'golden' },
]
const WALLS = 24
const SEEN = 'rf:museum:seen'
type Rect = { x: number; y: number; w: number; h: number }

export default function Museum({
  curated, pool, loadLive, covered, onOpen, onClose,
}: {
  curated: Project[]
  pool: Project[]
  loadLive: (kind: 'trending' | 'fresh' | 'help') => Promise<Project[]>
  /** a project page is open on top */
  covered: boolean
  onOpen: (p: Project, tab?: 'about' | 'contribute' | 'comments') => void
  onClose: () => void
}) {
  const social = useSocial()
  const host = useRef<HTMLDivElement>(null)
  const stick = useRef<HTMLDivElement>(null)
  const engine = useRef<MuseumEngine | null>(null)
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const [kind, setKind] = useState<Exhibit>('picks')
  const [art, setArt] = useState<Project[]>([])
  const [status, setStatus] = useState<'ok' | 'loading' | 'error'>('ok')
  const [near, setNear] = useState<number | null>(null)
  const [focus, setFocus] = useState<number | null>(null)
  const [moved, setMoved] = useState(false)
  const [rect, setRect] = useState<Rect | null>(null)
  const [big, setBig] = useState(false)
  const [title, setTitle] = useState(true)
  const [seen, setSeen] = useState<Set<string>>(() => {
    try { return new Set(JSON.parse(localStorage.getItem(SEEN) || '[]')) } catch { return new Set() }
  })
  const exhibit = EXHIBITS.find((e) => e.key === kind)!
  const blank = !social.posts.length && !Object.keys(social.saves).length && !Object.keys(social.likes).length
  const line = kind === 'foryou' && blank ? 'Like or save a few projects and this wing rehangs around you' : exhibit.line
  const touch = useMemo(() => matchMedia('(pointer: coarse)').matches, [])

  /* ---------- the 3D garden ---------- */
  useEffect(() => {
    document.body.style.overflow = 'hidden'
    // let the title card paint before the heavy lifting
    const t = setTimeout(() => {
      try {
        engine.current = new MuseumEngine(host.current!, stick.current!, {
          onNear: setNear,
          onPick: (i) => setFocus(i),
          onMoved: () => setMoved(true),
          onRect: setRect,
        }, 'golden')
        if (import.meta.env.DEV) (window as unknown as Record<string, unknown>).__museum = engine.current
        engine.current.canvas.focus({ preventScroll: true })
        setReady(true)
      } catch (e) {
        console.error(e)
        setFailed(true)
      }
    }, 60)
    return () => {
      clearTimeout(t)
      engine.current?.dispose()
      engine.current = null
      document.body.style.overflow = ''
    }
  }, [])

  useEffect(() => { if (engine.current) engine.current.paused = covered }, [covered, ready])

  /* ---------- exhibitions ---------- */
  const forYou = useCallback(() => {
    const all = new Map<string, Project>()
    for (const p of [...curated, ...pool]) all.set(p.id, p)
    const mine = [...social.posts, ...Object.values(social.saves), ...Object.keys(social.likes).flatMap((id) => all.get(id) ?? [])]
    const taste = new Map<string, number>()
    for (const p of mine) for (const t of [...(p.tags ?? []), ...p.topics.slice(0, 6)]) taste.set(t, (taste.get(t) ?? 0) + 1)
    const score = (p: Project) => [...(p.tags ?? []), ...p.topics].reduce((s, t) => s + (taste.get(t) ?? 0), 0)
    const own = new Map(mine.map((p) => [p.id, p]))
    const rest = [...pool, ...curated].filter((p) => !own.has(p.id))
    if (taste.size) rest.sort((a, b) => score(b) - score(a))
    // things you already chose, then things like them
    return [...[...own.values()].slice(0, 8), ...rest].slice(0, WALLS)
  }, [curated, pool, social.posts, social.saves, social.likes])

  const latest = useRef({ forYou, curated, loadLive })
  latest.current = { forYou, curated, loadLive }
  const poolReady = pool.length >= WALLS
  useEffect(() => {
    if (!ready) return
    let stale = false
    const show = (list: Project[]) => {
      if (stale) return
      setArt(list)
      setStatus('ok')
      engine.current?.hang(list)
    }
    if (kind === 'picks') show(latest.current.curated.slice(0, WALLS))
    else if (kind === 'foryou') show(latest.current.forYou())
    else {
      setStatus('loading')
      latest.current.loadLive(kind).then((l) => show(l.slice(0, WALLS))).catch(() => !stale && setStatus('error'))
    }
    return () => { stale = true }
  }, [kind, ready, kind === 'foryou' && poolReady])

  useEffect(() => {
    engine.current?.setMood(exhibit.mood)
    setTitle(true)
    const t = setTimeout(() => setTitle(false), 3600)
    return () => clearTimeout(t)
  }, [kind, ready])

  const change = (k: Exhibit) => {
    if (k === kind && status !== 'error') return
    setFocus(null)
    setKind(k)
    engine.current?.canvas.focus({ preventScroll: true })
  }

  /* ---------- stepping up to a painting ---------- */
  const project = focus === null ? null : art[focus] ?? null
  useEffect(() => {
    const e = engine.current
    if (!e) return
    const fit = () => {
      const w = innerWidth, h = innerHeight, tall = w < 860
      e.setInsets(tall ? { left: 30, right: 30, top: 84, bottom: h * 0.5 } : { left: w * 0.075, right: Math.min(480, w * 0.38), top: 108, bottom: 138 })
    }
    fit()
    addEventListener('resize', fit)
    e.inspect(focus)
    setBig(false)
    return () => removeEventListener('resize', fit)
  }, [focus, ready])

  useEffect(() => {
    if (!project || seen.has(project.id)) return
    const next = new Set(seen).add(project.id)
    setSeen(next)
    try { localStorage.setItem(SEEN, JSON.stringify([...next])) } catch { /* storage full */ }
  }, [project, seen])

  const move = useCallback((d: number) => setFocus((f) => (f === null || !art.length ? f : (f + d + art.length) % art.length)), [art.length])

  const coveredRef = useRef(covered)
  coveredRef.current = covered
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (coveredRef.current) return
      if (e.key === 'Escape') big ? setBig(false) : focus === null ? onClose() : setFocus(null)
      if (focus === null || big) return
      if (e.key === 'ArrowRight') move(1)
      if (e.key === 'ArrowLeft') move(-1)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [focus, big, move, onClose])

  const nearby = focus === null && near !== null ? art[near] : null
  const count = art.filter((p) => seen.has(p.id)).length

  if (failed)
    return (
      <div className="mz mz-failed" role="dialog" aria-label="Museum">
        <h2>The museum needs 3D graphics</h2>
        <p>This browser couldn’t start WebGL. Try another browser, or turn on hardware acceleration in its settings.</p>
        <button className="btn primary" onClick={onClose}>Back to the feed</button>
      </div>
    )

  return (
    <div className={'mz' + (focus !== null ? ' looking' : '') + (exhibit.mood === 'night' ? ' night' : '')} role="dialog" aria-label="Museum" ref={host}>
      <div className="mz-stick" ref={stick} aria-hidden><i /></div>

      <div className={'mz-title' + (title && focus === null ? ' on' : '')} aria-hidden>
        <small>The HakoJam Museum</small>
        <strong>{exhibit.label}</strong>
        <span>{line}</span>
      </div>

      <header className="mz-top">
        <nav className="mz-tabs" aria-label="Exhibitions">
          {EXHIBITS.map((e) => (
            <button key={e.key} className={e.key === kind ? 'on' : ''} aria-pressed={e.key === kind} onClick={() => change(e.key)}>{e.label}</button>
          ))}
        </nav>
        <button className="mz-round" onClick={() => (big ? setBig(false) : focus === null ? onClose() : setFocus(null))} aria-label={big ? 'Back in the frame' : focus === null ? 'Leave the museum' : 'Step back'}><Close /></button>
      </header>

      {status !== 'ok' && (
        <div className="mz-note" role="status">
          {status === 'loading' ? 'Hanging the new collection…' : (
            <>GitHub is busy, so this collection couldn’t be hung. <button onClick={() => { const k = kind; setKind('picks'); setTimeout(() => setKind(k), 50) }}>Try again</button></>
          )}
        </div>
      )}

      {focus === null && status === 'ok' && (
        <footer className="mz-foot">
          {nearby ? (
            <button className="mz-near" key={nearby.id} onClick={() => setFocus(near)}>
              <span><b>{nearby.name}</b><em>{nearby.pitch || nearby.description}</em></span>
              <kbd>{touch ? 'View' : 'E'}</kbd>
            </button>
          ) : !moved && ready ? (
            <div className="mz-hint">
              {touch ? <>Drag on the left to walk, on the right to look around. Tap a painting to see it.</> : <><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> walk <i /> <kbd>Shift</kbd> run <i /> <kbd>Space</kbd> jump <i /> drag to look</>}
            </div>
          ) : null}
          {art.length > 0 && <div className="mz-count">{count} of {art.length} seen</div>}
        </footer>
      )}

      {project && rect && <LiveFrame key={project.id} p={project} rect={rect} big={big} setBig={setBig} />}
      {project && focus !== null && (
        <Placard key={project.id + focus} p={project} n={focus + 1} of={art.length} exhibit={exhibit.label} asks={kind === 'help'} onOpen={onOpen} onMove={move} />
      )}
    </div>
  )
}

/** The real product, running inside the painting's frame. */
function LiveFrame({ p, rect, big, setBig }: { p: Project; rect: Rect; big: boolean; setBig: (b: boolean) => void }) {
  // the robot tried each site in a frame; for anything it hasn't met, let people find out
  const blocked = p.pics?.embed === false
  const sure = !!p.pics?.embed
  const [on, setOn] = useState(sure)
  const [loaded, setLoaded] = useState(false)
  if (!p.homepage) return null
  const W = innerWidth, H = innerHeight, phone = W < 860
  const r = big ? { x: phone ? 8 : 28, y: phone ? 64 : 76, w: W - (phone ? 16 : 56), h: H - (phone ? 76 : 104) } : rect
  const virtual = big ? Math.max(r.w, phone ? 0 : 1100) : phone ? 640 : Math.max(1180, r.w)
  const k = r.w / virtual
  return (
    <div className={'mz-live' + (loaded ? ' loaded' : '') + (big ? ' big' : '')} style={{ left: r.x, top: r.y, width: r.w, height: r.h }}>
      {on && (
        <iframe
          src={p.homepage}
          title={`${p.name}, live`}
          onLoad={() => setLoaded(true)}
          style={{ width: virtual, height: r.h / k, transform: `scale(${k})` }}
          sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
        />
      )}
      <div className="mz-live-bar">
        {blocked ? (
          <a href={p.homepage} target="_blank" rel="noopener noreferrer">This one only runs on its own site <External size={13} /></a>
        ) : !on ? (
          <button onClick={() => setOn(true)}><Play size={11} /> Bring it to life</button>
        ) : !loaded ? (
          <span><i className="mz-dot" /> Waking up {hostOf(p.homepage)}</span>
        ) : (
          <>
            <button onClick={() => setBig(!big)}>{big ? 'Back in the frame' : 'Make it bigger'}</button>
            {!sure && <a href={p.homepage} target="_blank" rel="noopener noreferrer">Blank? Open it <External size={13} /></a>}
          </>
        )}
      </div>
    </div>
  )
}

function Placard({ p, n, of, exhibit, asks, onOpen, onMove }: { p: Project; n: number; of: number; exhibit: string; /** show what the makers asked for */ asks: boolean; onOpen: (p: Project, tab?: 'about' | 'contribute' | 'comments') => void; onMove: (d: number) => void }) {
  const social = useSocial()
  const liked = !!social.likes[p.id], saved = !!social.saves[p.id], talk = social.comments[p.id]?.length ?? 0
  const [needs, setNeeds] = useState<Issue[]>([])
  useEffect(() => {
    let stale = false
    if (asks) catalogIssues(p.id).then((l) => !stale && setNeeds(l.filter(isFree).slice(0, 2))).catch(() => {})
    return () => { stale = true }
  }, [asks, p.id])
  return (
    <aside className="mz-card">
      <small>{exhibit}, no. {n} of {of}</small>
      <h2>{p.name}</h2>
      <a className="mz-by" href={`https://github.com/${p.owner}`} target="_blank" rel="noopener noreferrer">
        <img src={avatar(p, 56)} alt="" /> {p.owner}
        {p.stars != null && <span><Star size={13} /> {compact(p.stars)}</span>}
      </a>
      <p>{p.pitch || p.description || 'No description yet.'}</p>
      {needs.length > 0 && (
        <ul className="mz-needs" aria-label="What they need">
          {needs.map((i) => (
            <li key={i.number}><a href={i.url} target="_blank" rel="noopener noreferrer">{i.title}</a><span>asked {timeAgo(i.createdAt)}</span></li>
          ))}
        </ul>
      )}
      <div className="mz-acts">
        <button className={liked ? 'like' : ''} aria-pressed={liked} onClick={() => social.toggleLike(p.id)}><Heart filled={liked} /> {liked ? 'Liked' : 'Like'}</button>
        <button className={saved ? 'save' : ''} aria-pressed={saved} onClick={() => social.toggleSave(p)}><Bookmark filled={saved} /> {saved ? 'Saved' : 'Save'}</button>
        <button onClick={() => onOpen(p, 'comments')}><Chat /> {talk || 'Comment'}</button>
      </div>
      <div className="mz-go">
        {p.homepage && <a className="btn primary" href={p.homepage} target="_blank" rel="noopener noreferrer">Open product <External size={14} /></a>}
        <button className="btn" onClick={() => onOpen(p, 'contribute')}>Contribute</button>
      </div>
      <div className="mz-step">
        <button onClick={() => onMove(-1)}><Chevron dir="left" size={16} /> Previous</button>
        <button onClick={() => onMove(1)}>Next <Chevron size={16} /></button>
      </div>
    </aside>
  )
}
