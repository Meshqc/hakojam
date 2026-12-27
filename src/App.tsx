import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { allIssues, inCatalog, jobs, loadCatalog, openTasks, searchCatalog } from './catalog'
import { AllTopics } from './components/AllTopics'
import { Card } from './components/Card'
import { Composer } from './components/Composer'
import { Garden, type Sky } from './components/Garden'
import { Ideas } from './components/Ideas'
import { LendAHand } from './components/LendAHand'
import { Chevron, Close, Grid, Logo, Moon, Plus, Search, Sparkle, Sun } from './components/Icons'
import { Masonry } from './components/Masonry'
import { ProjectSheet } from './components/ProjectSheet'
import { IDEAS, SORTS, arrange, fits, forIdea, shelves, surprise, think, type Filter, type Sort } from './explore'
import { RateLimitError, getRepo, looksLikeProduct, searchRepos } from './github'
import { HIDDEN } from './goals'
import { SEED_PROJECTS } from './seed'
import { useSocial } from './social'
import { useTheme } from './theme'
import type { Project } from './types'
import { hostOf } from './util'

// three.js only downloads when someone visits
const Museum = lazy(() => import('./components/Museum'))

/** Cards hung at a time as you scroll. */
const PAGE = 40

type Tab = 'explore' | 'ideas' | 'hand' | 'saved' | 'search'

const TABS: { key: Tab; label: string }[] = [
  { key: 'explore', label: 'Explore' },
  { key: 'ideas', label: 'Ideas' },
  { key: 'hand', label: 'Lend a hand' },
  { key: 'saved', label: 'Saved' },
]
const HASH: Partial<Record<Tab, string>> = { hand: '#/help', ideas: '#/ideas' }
const hashOf = (t: Tab) => HASH[t] ?? '#/'

/** Every tab has its own time of day, like the museum's collections. */
const SCENES: Record<Tab, { sky: Sky; title: string }> = {
  explore: { sky: 'afternoon', title: 'See what people are building' },
  ideas: { sky: 'dusk', title: 'No idea where to start? Start here' },
  hand: { sky: 'morning', title: 'Someone here could use your help' },
  saved: { sky: 'night', title: 'The ones you wanted to keep' },
  search: { sky: 'afternoon', title: '' },
}
/** In the dark theme the garden closes for the day: dusk for Ideas, night everywhere else. */
const skyFor = (tab: Tab, dark: boolean): Sky => (dark && tab !== 'ideas' ? 'night' : SCENES[tab].sky)

const EVERYTHING: Filter = { category: null, topic: null }
/** A new number each visit, so the wall is hung a little differently every time you come back. */
const VISIT = Math.floor(Math.random() * 2 ** 31)
const DEALT = 'rf:surprised'
const dealtBefore = (): Set<string> => {
  try { return new Set(JSON.parse(localStorage.getItem(DEALT) ?? '[]')) } catch { return new Set() }
}

type SheetTab = 'about' | 'contribute' | 'comments'

/** Column count matching the CSS breakpoints. */
function useColumns() {
  const calc = () => (innerWidth < 360 ? 1 : innerWidth <= 700 ? 2 : innerWidth <= 860 ? 3 : innerWidth <= 1150 ? 4 : innerWidth <= 1500 ? 5 : 6)
  const [n, setN] = useState(calc)
  useEffect(() => {
    const f = () => setN(calc())
    addEventListener('resize', f)
    return () => removeEventListener('resize', f)
  }, [])
  return n
}

/** One row of choices: pick one, pick it again to clear it. */
function Chips({ label, all, options, value, onPick, className = '', none = false }: { label: string; all: string; options: { name: string; count?: number }[]; value: string | null; onPick: (v: string | null) => void; className?: string; /** nothing is chosen right now, not even "all" */ none?: boolean }) {
  return (
    <div className={'chips ' + className} role="group" aria-label={label}>
      <button className={'chip' + (!value && !none ? ' on' : '')} aria-pressed={!value && !none} onClick={() => onPick(null)}>{all}</button>
      {options.map(({ name: n, count }) => (
        <button key={n} className={'chip' + (value === n ? ' on' : '')} aria-pressed={value === n} onClick={() => onPick(value === n ? null : n)}>
          {n}{count !== undefined && <span className="n">{count}</span>}
        </button>
      ))}
    </div>
  )
}

const projectKey = (p: Project) => p.id

/** Your own posts and saves, with the robot's pictures and today's numbers when it knows the project. */
const freshen = (p: Project): Project => {
  const c = inCatalog(p.id)
  // a post keeps the website its author typed; the robot's pictures only count if they show that site
  const homepage = p.postedBy ? p.homepage : c?.homepage
  const pics = hostOf(homepage) === hostOf(c?.homepage) ? c?.pics : undefined
  return c ? { ...c, pitch: p.pitch ?? c.pitch, tags: p.tags ?? c.tags, goals: p.goals, categories: p.categories, homepage, pics, cover: p.cover, postedBy: p.postedBy, postedAt: p.postedAt } : { ...p, pics: undefined } // its pictures left with it
}

export default function App() {
  const { posts, saves } = useSocial()
  const [theme, toggleTheme] = useTheme()
  const [tab, setTab] = useState<Tab>('explore')
  const [filter, setFilterTo] = useState<Filter>(EVERYTHING)
  const [sort, setSortTo] = useState<Sort>('mixed')
  /** the hand of projects dealt by Surprise me, or null when browsing normally */
  const [dealt, setDealt] = useState<Project[] | null>(null)
  /** the page with every topic, instead of the wall */
  const [map, setMap] = useState(false)
  /** an idea from the list, or one typed in someone's own words */
  const [idea, setIdea] = useState<{ name: string } | { typed: string } | null>(null)
  const [thought, setThought] = useState('')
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
  const enterButton = useRef<HTMLButtonElement>(null)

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

  useEffect(() => setShown(PAGE), [tab, filter, sort, dealt, idea, submitted])
  const asked = useRef('')
  asked.current = submitted
  useEffect(() => setWider(null), [submitted])

  const typed = useMemo(() => (catalog && idea && 'typed' in idea ? think(catalog, idea.typed) : null), [catalog, idea])
  const all = useMemo(() => {
    if (!catalog || tab === 'hand') return []
    if (tab === 'saved') return Object.values(saves).map(freshen)
    if (tab === 'ideas') return typed ? typed.found : idea && 'name' in idea ? forIdea(catalog, idea.name, VISIT) : []
    if (tab === 'search') {
      const here = searchCatalog(catalog, submitted)
      const ids = new Set(here.map((p) => p.id))
      return [...here, ...(wider ?? []).filter((p) => !ids.has(p.id))]
    }
    if (dealt) return dealt
    const mine = posts.map(freshen).filter((p) => fits(p, filter))
    const ids = new Set(mine.map((p) => p.id.toLowerCase()))
    const rest = catalog.filter((p) => !ids.has(p.id.toLowerCase()) && fits(p, filter))
    return sort === 'mixed' ? [...mine, ...arrange(rest, sort, VISIT)] : arrange([...mine, ...rest], sort, VISIT)
  }, [tab, filter, sort, dealt, idea, typed, posts, saves, catalog, submitted, wider])
  const feed = useMemo(() => all.slice(0, shown), [all, shown])
  /** Every category and topic with its number of projects. */
  const topics = useMemo(() => {
    if (!catalog) return null
    const ids = new Set(posts.map((p) => p.id.toLowerCase()))
    const pool = [...posts.map(freshen), ...catalog.filter((p) => !ids.has(p.id.toLowerCase()))]
    return shelves(pool)
  }, [catalog, posts])
  const more = shown < all.length
  const mapped = tab === 'explore' && map
  const choosing = tab === 'ideas' && !idea

  const searchGitHub = useCallback(() => {
    setSearching(true)
    searchRepos(`${submitted} in:name,description,topics stars:>10`)
      // the same rules as the rest of the wall, except that a project without a website may show up last
      .then((l) => l.filter((p) => !HIDDEN.has(p.id) && looksLikeProduct({ ...p, homepage: 'https://any.example' })))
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

  /* ---------- choosing what's on the wall ---------- */
  const setFilter = (f: Filter) => { setDealt(null); setMap(false); setFilterTo(f) }
  const setSort = (s: Sort) => { setDealt(null); setMap(false); setSortTo(s) }
  const deal = () => {
    setMap(false)
    const seen = dealtBefore()
    setDealt(surprise(catalog ?? [], seen))
    try { localStorage.setItem(DEALT, JSON.stringify([...seen])) } catch { /* private window: it just may repeat itself */ }
  }
  const home = () => { setDealt(null); setMap(false); setFilterTo(EVERYTHING); setSortTo('mixed') }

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
    history.replaceState(null, '', museum ? '#/museum' : hashOf(tab))
  }, [museum, tab])

  const enterMuseum = useCallback(() => {
    setMuseum(true)
    history.replaceState(null, '', '#/museum')
  }, [])
  const leaveMuseum = useCallback(() => {
    setMuseum(false)
    history.replaceState(null, '', hashOf(tab))
    setTimeout(() => enterButton.current?.focus({ preventScroll: true }))
  }, [tab])
  // on a phone the tabs overflow: bring the chosen one fully into view
  const tabBar = useRef<HTMLElement>(null)
  useEffect(() => {
    const bar = tabBar.current, on = bar?.querySelector<HTMLElement>('.on')
    if (bar && on) bar.scrollTo({ left: on.offsetLeft - (bar.clientWidth - on.offsetWidth) / 2, behavior: 'smooth' })
  }, [tab])
  const toTabs = () => { if (scrollY > (tabBar.current?.offsetTop ?? 0)) tabBar.current?.scrollIntoView() }
  const pickIdea = (i: typeof idea) => { setIdea(i); toTabs() }
  const pickTopic = (category: string, topic: string | null) => { pick('explore'); setFilter({ category, topic }); toTabs() }
  const pick = (t: Tab) => {
    if (t === 'ideas') setIdea(null)
    setTab(t)
    history.replaceState(null, '', hashOf(t))
  }
  const loadHelp = useCallback(async () => {
    return jobs(openTasks(catalog ?? [], await allIssues()))
  }, [catalog])

  useEffect(() => {
    if (!catalog) return
    const fromHash = () => {
      if (location.hash === '#/museum') { setOpen(null); return setMuseum(true) }
      // Ideas used to be called Collections
      const t = TABS.find((t) => HASH[t.key] === location.hash.replace('#/collections', '#/ideas'))
      if (t) { setOpen(null); setMuseum(false); return setTab(t.key) }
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
      {/* everything behind an open dialog is out of reach for Tab and screen readers */}
      <div inert={museum || !!open || composing}>
      <header className={'topbar' + (scrolled ? ' solid' : '')}>
        <button className="brand" aria-label="HakoJam home" onClick={() => { pick('explore'); home(); scrollTo({ top: 0 }) }}>
          <Logo />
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
          <input aria-label="Search projects" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search projects: “habit tracker”, “pdf”, “3d”…" />
        </form>
        <button className="icon-btn theme" aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'} onClick={toggleTheme}>
          {theme === 'dark' ? <Sun /> : <Moon />}
        </button>
        <button className="btn primary" aria-label="Share a project" onClick={() => setComposing(true)}>
          <Plus size={16} /> <span className="hide-sm">Share a project</span>
        </button>
      </header>

      <Garden sky={skyFor(tab, theme === 'dark')}>
        <div className="garden-copy" key={tab}>
          <h1>{tab === 'search' ? `Projects for “${submitted}”` : SCENES[tab].title}</h1>
          <button className="enter" ref={enterButton} onClick={enterMuseum}>Walk through the museum <Chevron size={17} /></button>
        </div>
      </Garden>

      <div className="wall">
      <nav className="tabs" aria-label="Sections" ref={tabBar}>
        {TABS.map((t) => (
          <button key={t.key} className={'tab' + (tab === t.key ? ' on' : '')} aria-pressed={tab === t.key} onClick={() => pick(t.key)}>
            {t.label}
            {t.key === 'saved' && Object.keys(saves).length > 0 && <span className="count">{Object.keys(saves).length}</span>}
          </button>
        ))}
      </nav>

      {tab === 'explore' && (
        <div className="filters">
          <Chips label="Category" all="Everything" options={(topics ?? []).map(({ name }) => ({ name }))} value={map || dealt ? null : filter.category} none={map || !!dealt} onPick={(category) => setFilter({ category, topic: null })} />
          {filter.category && !map && !dealt && (
            <Chips className="sub" label={`Topics in ${filter.category}`} all={`All ${filter.category.toLowerCase().replace(/^ai\b/, 'AI')}`} options={topics?.find((c) => c.name === filter.category)?.topics ?? []} value={filter.topic} onPick={(topic) => setFilter({ ...filter, topic })} />
          )}
          <div className="order">
            <div className="seg sort" role="group" aria-label="Order">
              {(Object.keys(SORTS) as Sort[]).map((k) => (
                <button key={k} className={!dealt && !map && sort === k ? 'on' : ''} aria-pressed={!dealt && !map && sort === k} onClick={() => setSort(k)}>{SORTS[k]}</button>
              ))}
            </div>
            <button className={'btn' + (map ? ' on' : '')} aria-pressed={map} onClick={() => { setDealt(null); setMap(!map) }} disabled={!catalog}><Grid size={16} /> All topics</button>
            <button className="btn surprise" onClick={deal} disabled={!catalog}><Sparkle size={16} /> Surprise me</button>
          </div>
          {dealt && <p className="wall-note" role="status">{dealt.length} projects from all over. None come back until you’ve seen them all.</p>}
        </div>
      )}

      {tab === 'ideas' && (
        <div className="thinking">
          <form onSubmit={(e) => { e.preventDefault(); if (thought.trim()) pickIdea({ typed: thought.trim() }) }}>
            <label htmlFor="thought">What do you have in mind?</label>
            <div className="thought">
              <input id="thought" value={thought} onChange={(e) => setThought(e.target.value)} placeholder="Plan a trip, start a podcast, tidy up my files…" maxLength={120} />
              <button className="btn primary" disabled={!catalog}>Find projects</button>
            </div>
          </form>
          {idea && (
            <div className="thought-about" role="status">
              <button className="btn sm" onClick={() => pickIdea(null)}>All ideas</button>
              {'name' in idea ? <p><b>{idea.name}</b> {IDEAS.find((i) => i.name === idea.name)?.line}</p> : (
                <p><b>“{idea.typed}”</b> {all.length ? `${all.length} project${all.length === 1 ? '' : 's'} that might help.` : 'Nothing close to that yet.'}</p>
              )}
              {typed?.topics.filter((t) => topics?.some((c) => c.name === t.category && c.topics.some((x) => x.name === t.topic))).map((t) => (
                <button key={t.category + t.topic} className="chip" onClick={() => pickTopic(t.category, t.topic)}>{t.topic}</button>
              ))}
            </div>
          )}
        </div>
      )}

      {notice && (
        <div className="notice" role="status">
          <span>{notice}</span>
          <button className="icon-btn" aria-label="Dismiss" onClick={() => setNotice(null)}><Close size={16} /></button>
        </div>
      )}

      {tab === 'hand' ? catalog && <main><LendAHand catalog={catalog} onOpen={openProject} /></main>
        : mapped ? topics && <main><AllTopics shelves={topics} onPick={pickTopic} /></main>
        : choosing ? catalog && <main><Ideas catalog={catalog} visit={VISIT} onPick={(name) => pickIdea({ name })} /></main> : (
        <main className="feed">
          <Masonry items={feed} cols={cols} keyOf={projectKey} render={(p) => <Card p={p} onOpen={openProject} />} />
        </main>
      )}

      <div className="feed-foot" ref={sentinel}>
        {!catalog ? (
          <span className="muted">Hanging the pictures…</span>
        ) : tab === 'hand' || mapped || choosing ? null : tab === 'search' ? (
          <>
            {all.length === 0 && <span className="muted">Nothing in our collection for “{submitted}”{wider ? ', or on GitHub' : ''}.</span>}
            {!wider && <button className="btn" onClick={searchGitHub} disabled={searching}>{searching ? 'Searching GitHub…' : 'Search all of GitHub'}</button>}
          </>
        ) : tab === 'explore' && dealt ? (
          <>
            <button className="btn primary" onClick={() => { deal(); document.querySelector('.tabs')?.scrollIntoView() }}><Sparkle size={16} /> Another {dealt.length}</button>
            <button className="btn" onClick={home}>Back to exploring</button>
          </>
        ) : all.length === 0 ? (
          <>
            <span className="muted">{tab === 'saved' ? 'Nothing saved yet. Tap the bookmark on a project to keep it here.' : tab === 'ideas' ? 'Try saying it another way, or start from one of our ideas.' : 'Nothing here yet.'}</span>
            {tab === 'explore' && <button className="btn" onClick={home}>Show everything</button>}
          </>
        ) : (
          !more && tab !== 'saved' && <span className="muted">That’s all {all.length}. New ones are hung every few hours.</span>
        )}
      </div>

      </div>
      </div>

      {museum && catalog && (
        <div inert={!!open}>
        <Suspense fallback={<div className="museum-wait">Opening the museum…</div>}>
          <Museum pool={catalog} visit={VISIT} loadHelp={loadHelp} covered={!!open} onOpen={openProject} onClose={leaveMuseum} />
        </Suspense>
        </div>
      )}
      {open && <ProjectSheet key={open.id + openTab} p={open} onClose={close} initialTab={openTab} />}
      {composing && (
        <Composer
          onClose={() => setComposing(false)}
          onPosted={(p) => {
            setComposing(false)
            setTab('explore')
            home()
            openProject(freshen(p))
          }}
        />
      )}
    </>
  )
}
