import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { allIssues, fresh, inCatalog, isFree, loadCatalog, openTasks, searchCatalog, trending } from './catalog'
import { Card } from './components/Card'
import { Composer } from './components/Composer'
import { Garden, type Sky } from './components/Garden'
import { LendAHand } from './components/LendAHand'
import { Chevron, Plus, Search } from './components/Icons'
import { ProjectSheet } from './components/ProjectSheet'
import { RateLimitError, getRepo, searchRepos } from './github'
import { SEED_PROJECTS, TAGS } from './seed'
import { useSocial } from './social'
import type { Project } from './types'
import { hostOf } from './util'

// three.js only downloads when someone visits
const Museum = lazy(() => import('./components/Museum'))

/** Cards hung at a time as you scroll. */
const PAGE = 40

type Tab = 'foryou' | 'trending' | 'fresh' | 'hand' | 'saved' | 'search'

const TABS: { key: Tab; label: string }[] = [
  { key: 'foryou', label: 'For you' },
  { key: 'trending', label: 'Trending' },
  { key: 'fresh', label: 'Fresh this week' },
  { key: 'hand', label: 'Lend a hand' },
  { key: 'saved', label: 'Saved' },
]

/** Every tab has its own time of day, like the museum's collections. */
const SCENES: Record<Tab, { sky: Sky; title: string }> = {
  foryou: { sky: 'afternoon', title: 'See what people are building' },
  trending: { sky: 'dusk', title: 'What everyone is starring right now' },
  fresh: { sky: 'morning', title: 'Brand new this week' },
  hand: { sky: 'morning', title: 'Someone here could use your help' },
  saved: { sky: 'night', title: 'The ones you wanted to keep' },
  search: { sky: 'afternoon', title: '' },
}

type SheetTab = 'about' | 'contribute' | 'comments'

/** Column count matching the CSS breakpoints. Cards go round-robin into fixed columns so loading more never reshuffles what's on screen. */
function useColumns() {
  const calc = () => (innerWidth <= 800 ? 2 : innerWidth <= 1150 ? 3 : innerWidth <= 1500 ? 4 : 5)
  const [n, setN] = useState(calc)
  useEffect(() => {
    const f = () => setN(calc())
    addEventListener('resize', f)
    return () => removeEventListener('resize', f)
  }, [])
  return n
}

/** Your own posts and saves, with the robot's pictures and today's numbers when it knows the project. */
const freshen = (p: Project): Project => {
  const c = inCatalog(p.id)
  // a post keeps the website its author typed; the robot's pictures only count if they show that site
  const homepage = p.postedBy ? p.homepage : c?.homepage
  const pics = hostOf(homepage) === hostOf(c?.homepage) ? c?.pics : undefined
  return c ? { ...c, pitch: p.pitch ?? c.pitch, tags: p.tags ?? c.tags, homepage, pics, cover: p.cover, postedBy: p.postedBy, postedAt: p.postedAt } : { ...p, pics: undefined } // its pictures left with it
}

export default function App() {
  const { posts, saves } = useSocial()
  const [tab, setTab] = useState<Tab>('foryou')
  const [tag, setTag] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [submitted, setSubmitted] = useState('')
  /** null while the collection is still arriving */
  const [catalog, setCatalog] = useState<Project[] | null>(null)
  const [shown, setShown] = useState(PAGE)
  /** results from all of GitHub, only fetched when asked for */
  const [wider, setWider] = useState<Project[] | null>(null)
  const [searching, setSearching] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [open, setOpen] = useState<Project | null>(null)
  const [openTab, setOpenTab] = useState<SheetTab>('about')
  const [composing, setComposing] = useState(false)
  const [museum, setMuseum] = useState(false)
  const cols = useColumns()
  const [scrolled, setScrolled] = useState(false)
  const sentinel = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const f = () => setScrolled(scrollY > 30)
    f()
    addEventListener('scroll', f, { passive: true })
    return () => removeEventListener('scroll', f)
  }, [])

  useEffect(() => {
    loadCatalog()
      .then(setCatalog)
      .catch(() => {
        setCatalog(SEED_PROJECTS)
        setNotice('The full collection didn’t load, so here are our favourites. Refresh to try again.')
      })
  }, [])

  useEffect(() => setShown(PAGE), [tab, tag, submitted])
  const asked = useRef('')
  asked.current = submitted
  useEffect(() => setWider(null), [submitted])

  const all = useMemo(() => {
    if (!catalog || tab === 'hand') return []
    if (tab === 'saved') return Object.values(saves).map(freshen)
    if (tab === 'trending') return trending(catalog)
    if (tab === 'fresh') return fresh(catalog)
    if (tab === 'search') {
      const here = searchCatalog(catalog, submitted)
      const ids = new Set(here.map((p) => p.id))
      return [...here, ...(wider ?? []).filter((p) => !ids.has(p.id))]
    }
    const mine = posts.map(freshen)
    const ids = new Set(mine.map((p) => p.id.toLowerCase()))
    const list = [...mine, ...catalog.filter((p) => !ids.has(p.id.toLowerCase()))]
    return tag ? list.filter((p) => p.tags?.includes(tag)) : list
  }, [tab, tag, posts, saves, catalog, submitted, wider])
  const feed = useMemo(() => all.slice(0, shown), [all, shown])
  const more = shown < all.length

  const searchGitHub = useCallback(() => {
    setSearching(true)
    searchRepos(`${submitted} in:name,description,topics stars:>10`)
      .then((l) => submitted === asked.current && setWider([...l.filter((p) => p.homepage), ...l.filter((p) => !p.homepage)].map((p) => inCatalog(p.id) ?? p)))
      .catch((e) => setNotice(e instanceof RateLimitError ? e.message : 'Could not reach GitHub right now.'))
      .finally(() => setSearching(false))
  }, [submitted])

  /* ---------- hang more as you scroll ---------- */
  useEffect(() => {
    const el = sentinel.current
    if (!el || !more) return
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setShown((n) => n + PAGE), { rootMargin: '1400px' })
    io.observe(el)
    return () => io.disconnect()
  }, [more, shown])

  const columns = useMemo(() => {
    const out: Project[][] = Array.from({ length: cols }, () => [])
    feed.forEach((p, i) => out[i % cols].push(p))
    return out
  }, [feed, cols])

  /* ---------- deep links: #/p/owner/name ---------- */
  const find = useCallback(
    (id: string) => {
      const mine = [...posts, ...Object.values(saves)].find((p) => p.id.toLowerCase() === id.toLowerCase())
      return mine ? freshen(mine) : inCatalog(id)
    },
    [posts, saves],
  )

  const openProject = useCallback((p: Project, t: SheetTab = 'about') => {
    setOpen(p)
    setOpenTab(t)
    history.replaceState(null, '', `#/p/${p.id}`)
  }, [])

  const close = useCallback(() => {
    setOpen(null)
    history.replaceState(null, '', museum ? '#/museum' : tab === 'hand' ? '#/help' : '#/')
  }, [museum, tab])

  const enterMuseum = useCallback(() => {
    setMuseum(true)
    history.replaceState(null, '', '#/museum')
  }, [])
  const leaveMuseum = useCallback(() => {
    setMuseum(false)
    history.replaceState(null, '', tab === 'hand' ? '#/help' : '#/')
  }, [tab])
  // on a phone the tabs overflow: bring the chosen one fully into view
  const tabBar = useRef<HTMLElement>(null)
  useEffect(() => {
    const bar = tabBar.current, on = bar?.querySelector<HTMLElement>('.on')
    if (bar && on) bar.scrollTo({ left: on.offsetLeft - (bar.clientWidth - on.offsetWidth) / 2, behavior: 'smooth' })
  }, [tab])
  const pick = (t: Tab) => {
    setTab(t)
    history.replaceState(null, '', t === 'hand' ? '#/help' : '#/')
  }
  const curated = useMemo(() => (catalog ?? []).filter((p) => p.pick), [catalog])
  const loadExhibit = useCallback(async (kind: 'trending' | 'fresh' | 'help') => {
    const all = catalog ?? []
    if (kind !== 'help') return (kind === 'trending' ? trending : fresh)(all)
    return [...new Set(openTasks(all, await allIssues()).filter((t) => isFree(t.issue)).map((t) => t.p))]
  }, [catalog])

  useEffect(() => {
    if (!catalog) return
    const fromHash = () => {
      if (location.hash === '#/museum') return setMuseum(true)
      if (location.hash === '#/help') return setTab('hand')
      const m = location.hash.match(/^#\/p\/([^/]+\/[^/]+)$/)
      if (!m) return
      const id = decodeURIComponent(m[1])
      const k = find(id)
      if (k) setOpen(k)
      else getRepo(id).then(setOpen).catch((e) => setNotice(e instanceof RateLimitError ? e.message : `Couldn't load ${id}`))
    }
    fromHash()
    window.addEventListener('hashchange', fromHash)
    return () => window.removeEventListener('hashchange', fromHash)
    // when the collection arrives, then on hash changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [catalog])

  return (
    <>
      <header className={'topbar' + (scrolled ? ' solid' : '')}>
        <button className="brand" onClick={() => { pick('foryou'); setTag(null); scrollTo({ top: 0 }) }}>
          <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" />
          <span className="wordmark">HakoJam</span>
        </button>
        <form
          className="search"
          onSubmit={(e) => {
            e.preventDefault()
            if (!query.trim()) return
            setSubmitted(query.trim())
            pick('search')
          }}
        >
          <Search size={16} />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search projects — “habit tracker”, “pdf”, “3d”…" />
        </form>
        <button className="btn primary" onClick={() => setComposing(true)}>
          <Plus size={16} /> <span className="hide-sm">Share a project</span>
        </button>
      </header>

      <Garden sky={SCENES[tab].sky}>
        <div className="garden-copy" key={tab}>
          <h1>{tab === 'search' ? `Projects for “${submitted}”` : SCENES[tab].title}</h1>
          <button className="enter" onClick={enterMuseum}>Walk through the museum <Chevron size={17} /></button>
        </div>
      </Garden>

      <div className="wall">
      <nav className="tabs" aria-label="Collections" ref={tabBar}>
        {TABS.map((t) => (
          <button key={t.key} className={'tab' + (tab === t.key ? ' on' : '')} aria-pressed={tab === t.key} onClick={() => pick(t.key)}>
            {t.label}
            {t.key === 'saved' && Object.keys(saves).length > 0 && <span className="count">{Object.keys(saves).length}</span>}
          </button>
        ))}
      </nav>

      {tab === 'foryou' && (
        <div className="chips">
          <button className={'chip' + (!tag ? ' on' : '')} onClick={() => setTag(null)}>All</button>
          {TAGS.map((t) => (
            <button key={t} className={'chip' + (tag === t ? ' on' : '')} onClick={() => setTag(tag === t ? null : t)}>
              {t}
            </button>
          ))}
        </div>
      )}

      {notice && (
        <div className="notice" onClick={() => setNotice(null)}>
          {notice} <span className="muted">(tap to dismiss)</span>
        </div>
      )}

      {tab === 'hand' ? catalog && <main><LendAHand catalog={catalog} onOpen={openProject} /></main> : <main className="feed">
        {columns.map((col, i) => (
          <div className="feed-col" key={i}>
            {col.map((p) => (
              <Card key={p.id} p={p} onOpen={openProject} />
            ))}
          </div>
        ))}
      </main>}

      <div className="feed-foot" ref={sentinel}>
        {!catalog ? (
          <span className="muted">Hanging the pictures…</span>
        ) : tab === 'hand' ? null : tab === 'search' ? (
          <>
            {all.length === 0 && <span className="muted">Nothing in our collection for “{submitted}”{wider ? ', or on GitHub' : ''}.</span>}
            {!wider && <button className="btn" onClick={searchGitHub} disabled={searching}>{searching ? 'Searching GitHub…' : 'Search all of GitHub'}</button>}
          </>
        ) : all.length === 0 ? (
          <span className="muted">{tab === 'saved' ? 'Nothing saved yet. Tap the bookmark on a project to keep it here.' : 'No projects here yet.'}</span>
        ) : (
          !more && tab !== 'saved' && <span className="muted">That’s all {all.length}. New ones are hung every few hours.</span>
        )}
      </div>

      </div>

      {museum && catalog && (
        <Suspense fallback={<div className="museum-wait">Opening the museum…</div>}>
          <Museum curated={curated} pool={catalog} loadLive={loadExhibit} covered={!!open} onOpen={openProject} onClose={leaveMuseum} />
        </Suspense>
      )}
      {open && <ProjectSheet key={open.id + openTab} p={open} onClose={close} initialTab={openTab} />}
      {composing && (
        <Composer
          onClose={() => setComposing(false)}
          onPosted={(p) => {
            setComposing(false)
            setTab('foryou')
            setTag(null)
            openProject(freshen(p))
          }}
        />
      )}
    </>
  )
}
