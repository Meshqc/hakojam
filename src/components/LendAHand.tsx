import { useEffect, useMemo, useRef, useState } from 'react'
import { allIssues, isForBeginners, isFree, openTasks, picture, type Task } from '../catalog'
import { TAGS } from '../seed'
import type { Project } from '../types'
import { hostOf, langColor, timeAgo } from '../util'
import { External } from './Icons'

const PAGE = 30

/** Every open request for help in the collection, next to a picture of what you'd be helping. */
export function LendAHand({ catalog, onOpen }: { catalog: Project[]; onOpen: (p: Project, tab: 'contribute') => void }) {
  const [tasks, setTasks] = useState<Task[] | null | 'error'>(null)
  const [beginner, setBeginner] = useState(false)
  const [free, setFree] = useState(true)
  const [tag, setTag] = useState('')
  const [lang, setLang] = useState('')
  const [shown, setShown] = useState(PAGE)
  const end = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let stale = false
    allIssues().then((i) => !stale && setTasks(openTasks(catalog, i))).catch(() => !stale && setTasks('error'))
    return () => { stale = true }
  }, [catalog])

  const list = Array.isArray(tasks) ? tasks : []
  // an older collection doesn't say who is on what, so don't claim to know
  const known = list.some(({ issue }) => issue.taken !== undefined || issue.prs !== undefined)
  const languages = useMemo(() => {
    const n = new Map<string, number>()
    for (const { p } of list) if (p.language) n.set(p.language, (n.get(p.language) ?? 0) + 1)
    return [...n].sort((a, b) => b[1] - a[1]).map(([l]) => l)
  }, [tasks])
  const fits = useMemo(
    () => list.filter(({ p, issue }) => (!beginner || isForBeginners(issue)) && (!free || !known || isFree(issue)) && (!tag || p.tags?.includes(tag)) && (!lang || p.language === lang)),
    [tasks, beginner, free, tag, lang],
  )
  useEffect(() => setShown(PAGE), [fits])

  const more = shown < fits.length
  useEffect(() => {
    if (!end.current || !more) return
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setShown((n) => n + PAGE), { rootMargin: '1200px' })
    io.observe(end.current)
    return () => io.disconnect()
  }, [more, shown])

  if (tasks === null) return <p className="hand-note muted">Looking for people who asked for help…</p>
  if (tasks === 'error') return <p className="hand-note muted">The list of tasks didn’t load. Refresh to try again.</p>

  const projects = new Set(fits.map((t) => t.p.id)).size
  return (
    <section className="hand" aria-label="Open tasks">
      <div className="hand-filters">
        {known && <button className={'chip' + (free ? ' on' : '')} aria-pressed={free} onClick={() => setFree(!free)}>Nobody on it yet</button>}
        <button className={'chip' + (beginner ? ' on' : '')} aria-pressed={beginner} onClick={() => setBeginner(!beginner)}>Good for beginners</button>
        <select className={tag ? 'on' : ''} value={tag} onChange={(e) => setTag(e.target.value)} aria-label="Topic">
          <option value="">Any topic</option>
          {TAGS.map((t) => <option key={t}>{t}</option>)}
        </select>
        <select className={lang ? 'on' : ''} value={lang} onChange={(e) => setLang(e.target.value)} aria-label="Programming language">
          <option value="">Any language</option>
          {languages.map((l) => <option key={l}>{l}</option>)}
        </select>
      </div>
      <p className="hand-note muted" role="status">
        {fits.length ? `${fits.length} ${fits.length === 1 ? 'task' : 'tasks'} from ${projects} ${projects === 1 ? 'project' : 'projects'}, newest first` : 'Nothing matches. Try fewer filters.'}
      </p>
      <ul className="tasks">
        {fits.slice(0, shown).map(({ p, issue }) => (
          <li key={p.id + issue.number} className="task">
            <button className="task-pic" onClick={() => onOpen(p, 'contribute')} aria-label={`About ${p.name}`}>
              {p.pics && <img src={picture(p, 'card')} alt="" loading="lazy" />}
            </button>
            <div>
              <button className="task-for" onClick={() => onOpen(p, 'contribute')}>
                {p.name} {p.language && <span><i className="lang-dot" style={{ background: langColor(p.language) }} /> {p.language}</span>}
              </button>
              <h3><a href={issue.url} target="_blank" rel="noopener noreferrer">{issue.title} <External size={13} /></a></h3>
              <p className="task-what">{p.pitch || p.description || hostOf(p.homepage)}</p>
              <p className="task-facts">
                {isForBeginners(issue) && <span className="label">Good for beginners</span>}
                {!isFree(issue) && <span className="label busy">{issue.prs ? `${issue.prs} already trying` : 'Someone’s on it'}</span>}
                <span>asked {timeAgo(issue.createdAt)}</span>
                <span>{issue.comments ? `${issue.comments} ${issue.comments === 1 ? 'reply' : 'replies'}` : 'no replies yet'}</span>
              </p>
            </div>
          </li>
        ))}
      </ul>
      <div ref={end} />
    </section>
  )
}
