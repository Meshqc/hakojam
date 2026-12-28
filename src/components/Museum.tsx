import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { type Job, PIECES, picture, tidy } from '../catalog'
import { arrange, forMuseum } from '../explore'
import { avatar } from '../github'
import { MuseumEngine } from '../museum/engine'
import type { MoodName } from '../museum/moods'
import '../museum/museum.css'
import { useSocial } from '../social'
import type { Project } from '../types'
import { compact, hostOf, langColor, timeAgo } from '../util'
import { Bookmark, Chat, Chevron, Close, External, Heart, Play, Star } from './Icons'

const LEND = 'Lend a hand'
const EXHIBITS: { label: string; line: string; mood: MoodName }[] = [
  { label: 'Explore', line: 'A little of everything people are building', mood: 'golden' },
  { label: LEND, line: 'The woodworker’s shop: pick something to mend', mood: 'morning' },
]
const WALLS = 24
const SEEN = 'rf:museum:seen'
type Rect = { x: number; y: number; w: number; h: number }

export default function Museum({
  pool, visit, loadHelp, covered, onOpen, onClose,
}: {
  pool: Project[]
  /** the same visit always hangs the same paintings */
  visit: number
  loadHelp: () => Promise<Job[]>
  /** a project page is open on top */
  covered: boolean
  onOpen: (p: Project, tab?: 'about' | 'contribute' | 'comments') => void
  onClose: () => void
}) {
  const host = useRef<HTMLDivElement>(null)
  const stick = useRef<HTMLDivElement>(null)
  const rooms = useRef<HTMLElement>(null)
  const engine = useRef<MuseumEngine | null>(null)
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const [kind, setKind] = useState(EXHIBITS[0].label)
  const [art, setArt] = useState<Project[]>([])
  /** in the workshop, the request behind each piece */
  const [work, setWork] = useState<Job[]>([])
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
  const exhibit = EXHIBITS.find((e) => e.label === kind)!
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
          onDoor: () => { setFocus(null); setKind((k) => (k === LEND ? EXHIBITS[0].label : LEND)) },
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
  const latest = useRef({ pool, loadHelp })
  latest.current = { pool, loadHelp }
  const hung = useRef<number | null>(null)
  useEffect(() => {
    if (!ready) return
    let stale = false
    if (kind === LEND) {
      // the garden stays open, paintings and all, until the workshop is ready
      setStatus('loading')
      latest.current.loadHelp().then((l) => {
        if (stale) return
        engine.current?.stock(l)
        engine.current?.enter('shop')
        setFocus(null) // a painting picked while waiting stays behind in the garden
        setWork(l)
        setArt(l.map((j) => j.p))
        setStatus('ok')
      }).catch((e) => { console.error(e); if (!stale) setStatus('error') })
    } else {
      const all = latest.current.pool
      // a short list may not fill the walls with ideas alone, so the general mix takes what's left
      const list = [...new Set([...forMuseum(all, visit, WALLS), ...arrange(all, 'mixed', visit)])].slice(0, WALLS)
      setArt(list)
      setWork([])
      setStatus('ok')
      engine.current?.enter('garden')
      if (hung.current !== visit) engine.current?.hang(list)
      hung.current = visit
    }
    return () => { stale = true }
  }, [kind, ready, visit])

  useEffect(() => {
    engine.current?.setMood(exhibit.mood)
    // in a narrow window the rooms overflow: bring the chosen one fully into view
    const bar = rooms.current, on = bar?.querySelector<HTMLElement>('.on')
    if (bar && on) bar.scrollTo({ left: on.offsetLeft - (bar.clientWidth - on.offsetWidth) / 2, behavior: 'smooth' })
    setTitle(true)
    const t = setTimeout(() => setTitle(false), 3600)
    return () => clearTimeout(t)
  }, [kind, ready])

  const change = (k: string) => {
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
      e.setInsets(tall ? { left: 42, right: 42, top: 104, bottom: h * 0.5 } : { left: w * 0.085, right: Math.min(490, w * 0.39), top: 150, bottom: 160 })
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
        <span>{exhibit.line}</span>
      </div>

      <header className="mz-top">
        <nav className="mz-tabs" aria-label="Exhibitions" ref={rooms}>
          {EXHIBITS.map((e) => (
            <button key={e.label} className={e.label === kind ? 'on' : ''} aria-pressed={e.label === kind} onClick={() => change(e.label)}>{e.label}</button>
          ))}
        </nav>
        <button className="mz-round" onClick={() => (big ? setBig(false) : focus === null ? onClose() : setFocus(null))} aria-label={big ? 'Back in the frame' : focus === null ? 'Leave the museum' : 'Step back'}><Close /></button>
      </header>

      {status !== 'ok' && (
        <div className="mz-note" role="status">
          {status === 'loading' ? 'Opening the workshop…' : (
            <>The workshop couldn’t be opened. <button onClick={() => { setKind(EXHIBITS[0].label); setTimeout(() => setKind(LEND), 50) }}>Try again</button></>
          )}
        </div>
      )}

      {focus === null && status === 'ok' && (
        <footer className="mz-foot">
          {nearby && moved ? (
            <button className="mz-near" key={nearby.id} onClick={() => setFocus(near)}>
              {work[near!] ? <span><small style={{ color: PIECES[work[near!].piece].color }}>{PIECES[work[near!].piece].label}</small><b>{tidy(work[near!].issue.title)}</b><em>For {nearby.name}: {nearby.pitch || nearby.description}</em></span> : <span><b>{nearby.name}</b><em>{nearby.pitch || nearby.description}</em></span>}
              <kbd>{touch ? 'View' : 'E'}</kbd>
            </button>
          ) : !moved && ready ? (
            <div className="mz-hint">
              {touch ? <>Drag on the left to walk, on the right to look around. Tap {kind === LEND ? 'a piece' : 'a painting'} to see it.</> : <><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> walk <i /> <kbd>Shift</kbd> run <i /> <kbd>Space</kbd> jump <i /> drag to look</>}
            </div>
          ) : null}
          {art.length > 0 && <div className="mz-count">{count} of {art.length} seen</div>}
        </footer>
      )}

      <div className="mz-veil" key={work.length ? 'shop' : 'garden'} aria-hidden />

      {project && rect && !work.length && <LiveFrame key={project.id} p={project} rect={rect} big={big} setBig={setBig} />}
      {project && focus !== null && (work[focus]
        ? <JobCard key={project.id + focus} job={work[focus]} n={focus + 1} of={art.length} onOpen={onOpen} onMove={move} />
        : <Placard key={project.id + focus} p={project} n={focus + 1} of={art.length} exhibit={EXHIBITS[0].label} onOpen={onOpen} onMove={move} />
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

function Placard({ p, n, of, exhibit, onOpen, onMove }: { p: Project; n: number; of: number; exhibit: string; onOpen: (p: Project, tab?: 'about' | 'contribute' | 'comments') => void; onMove: (d: number) => void }) {
  const social = useSocial()
  const liked = !!social.likes[p.id], saved = !!social.saves[p.id], talk = social.comments[p.id]?.length ?? 0
  return (
    <aside className="mz-card">
      <small>{exhibit}, no. {n} of {of}</small>
      <h2>{p.name}</h2>
      <a className="mz-by" href={`https://github.com/${p.owner}`} target="_blank" rel="noopener noreferrer">
        <img src={avatar(p, 56)} alt="" /> {p.owner}
        {p.stars != null && <span><Star size={13} /> {compact(p.stars)}</span>}
      </a>
      <p>{p.pitch || p.description || 'No description yet.'}</p>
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

/** The tag on a piece in the workshop: what somebody asked for, and whose project it is. */
function JobCard({ job: { p, issue, piece }, n, of, onOpen, onMove }: { job: Job; n: number; of: number; onOpen: (p: Project, tab?: 'about' | 'contribute' | 'comments') => void; onMove: (d: number) => void }) {
  const social = useSocial()
  const saved = !!social.saves[p.id], pic = picture(p, 'card')
  const [shown, setShown] = useState(!!pic)
  return (
    <aside className="mz-card mz-job">
      {shown && <img className="mz-shot" src={pic} alt={`What ${p.name} looks like`} onError={() => setShown(false)} />}
      <div className="mz-whose">
        <b>{p.name}</b>
        <button className={saved ? 'save' : ''} aria-pressed={saved} onClick={() => social.toggleSave(p)}><Bookmark filled={saved} /> {saved ? 'Saved' : 'Save'}</button>
      </div>
      <p className="mz-what">{p.pitch || p.description || 'No description yet.'}</p>
      <div className="mz-ask">
        <small style={{ color: PIECES[piece].color }}>{PIECES[piece].label}, no. {n} of {of}</small>
        <h2>{tidy(issue.title)}</h2>
        <p className="mz-asked">
          {p.language && <span><i className="lang-dot" style={{ background: langColor(p.language) }} /> Written in {p.language}</span>}
          <span>Asked {timeAgo(issue.createdAt)}, {issue.comments ? `${issue.comments} ${issue.comments === 1 ? 'reply' : 'replies'}` : 'no replies yet'}</span>
        </p>
        <div className="mz-go">
          <a className="btn primary" href={issue.url} target="_blank" rel="noopener noreferrer">Read the request <External size={14} /></a>
          <button className="btn" onClick={() => onOpen(p, 'contribute')}>How to help</button>
        </div>
      </div>
      <div className="mz-step">
        <button onClick={() => onMove(-1)}><Chevron dir="left" size={16} /> Previous</button>
        <button onClick={() => onMove(1)}>Next <Chevron size={16} /></button>
      </div>
    </aside>
  )
}
