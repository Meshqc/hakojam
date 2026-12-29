import DOMPurify from 'dompurify'
import { marked } from 'marked'
import { useEffect, useMemo, useRef, useState } from 'react'
import { catalogIssues, picture } from '../catalog'
import { avatar, getReadme, goodFirstIssues, ogImage, readmeImages, resolveUrl, siteShot } from '../github'
import { useSocial } from '../social'
import { useDialogFocus } from '../useDialogFocus'
import type { Issue, Project } from '../types'
import { compact, hostOf, langColor, timeAgo } from '../util'
import { Bookmark, Chat, Chevron, Close, Copy, External, Fork, Heart, Image, Play, Share, Sparkle, Star } from './Icons'
import { MakeYourOwn } from './MakeYourOwn'

type Media = { kind: 'img' | 'tour' | 'shot' | 'og'; src: string; label: string }

function renderReadme(md: string, id: string): string {
  const html = DOMPurify.sanitize(marked.parse(md, { async: false }) as string)
  const tpl = document.createElement('template')
  tpl.innerHTML = html
  tpl.content.querySelectorAll('img').forEach((img) => {
    const s = img.getAttribute('src')
    if (s) img.setAttribute('src', resolveUrl(s, id, 'raw'))
    img.setAttribute('loading', 'lazy')
  })
  tpl.content.querySelectorAll('source').forEach((s) => s.remove())
  tpl.content.querySelectorAll('a').forEach((a) => {
    const h = a.getAttribute('href')
    if (!h || h.startsWith('#')) return
    a.setAttribute('href', resolveUrl(h, id, 'blob'))
    a.setAttribute('target', '_blank')
    a.setAttribute('rel', 'noopener noreferrer')
  })
  return tpl.innerHTML
}

/** mshots returns a "generating…" placeholder the first time; retry a few times until the real screenshot exists. */
function ShotImg({ src, alt }: { src: string; alt: string }) {
  const [attempt, setAttempt] = useState(0)
  const url = attempt ? `${src}&r=${attempt}` : src
  return (
    <img
      src={url}
      alt={alt}
      onLoad={(e) => {
        if (e.currentTarget.naturalWidth < 1000 && attempt < 6) setTimeout(() => setAttempt((a) => a + 1), 2500)
      }}
    />
  )
}

export function ProjectSheet({
  p,
  onClose,
  initialTab = 'about',
}: {
  p: Project
  onClose: () => void
  initialTab?: 'about' | 'contribute' | 'comments'
}) {
  const social = useSocial()
  const dialog = useDialogFocus<HTMLDivElement>()
  const [readme, setReadme] = useState<string | null | undefined>(undefined)
  const [mode, setMode] = useState<'gallery' | 'live'>('gallery')
  const [idx, setIdx] = useState(0)
  const [tab, setTab] = useState<'about' | 'make' | 'contribute' | 'comments'>(initialTab)
  const [write, setWrite] = useState(false) // came from the button, so go straight to the box
  const tabs = useRef<HTMLDivElement>(null)
  const [copied, setCopied] = useState<string | null>(null)
  // once the form is drawn: before that, a short page can't scroll far enough
  useEffect(() => { if (tab === 'make' && write) tabs.current?.scrollIntoView({ block: 'start' }) }, [tab, write])

  useEffect(() => {
    setReadme(undefined)
    setIdx(0)
    setMode('gallery')
    getReadme(p.id).then(setReadme).catch(() => setReadme(null))
  }, [p.id])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return // arrows move the cursor while writing
      if (e.key === 'ArrowRight') setIdx((i) => Math.min(i + 1, 20))
      if (e.key === 'ArrowLeft') setIdx((i) => Math.max(0, i - 1))
    }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [onClose])

  const media = useMemo<Media[]>(() => {
    const out: Media[] = []
    if (p.cover) out.push({ kind: 'img', src: p.cover, label: 'Cover' })
    const site = hostOf(p.homepage), page = picture(p, 'page'), phone = picture(p, 'phone')
    if (p.pics?.src || (p.pics && !page)) out.push({ kind: 'img', src: picture(p, 'card')!, label: 'From README' })
    if (page) out.push({ kind: 'tour', src: page, label: `${site}, scroll to look around` })
    if (phone) out.push({ kind: 'img', src: phone, label: 'On a phone' })
    if (readme) {
      for (const src of readmeImages(readme, p.id).slice(0, 10)) {
        if (src !== p.cover && src !== p.pics?.src) out.push({ kind: 'img', src, label: 'From README' })
      }
    }
    if (p.homepage && !page) out.push({ kind: 'shot', src: siteShot(p.homepage), label: `Live site · ${site}` })
    if (!p.pics) out.push({ kind: 'og', src: ogImage(p.id), label: 'GitHub card' })
    return out
  }, [p, readme])

  const at = Math.min(idx, media.length - 1)
  const cur = media[at]
  const readmeHtml = useMemo(() => (readme ? renderReadme(readme, p.id) : ''), [readme, p.id])
  const liked = !!social.likes[p.id]
  const saved = !!social.saves[p.id]
  const comments = social.comments[p.id] ?? []

  const copy = (text: string, what: string) => {
    navigator.clipboard?.writeText(text)
    setCopied(what)
    setTimeout(() => setCopied(null), 1600)
  }

  return (
    <div className="overlay" onClick={onClose}>
      <div className="sheet" ref={dialog} tabIndex={-1} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={p.id}>
        <button className="icon-btn sheet-close" onClick={onClose} aria-label="Close">
          <Close />
        </button>

        {/* ---------------- media: what it looks like ---------------- */}
        <section className="sheet-media">
          <div className="media-toolbar">
            <div className="seg">
              <button className={mode === 'gallery' ? 'on' : ''} aria-pressed={mode === 'gallery'} onClick={() => setMode('gallery')}>
                <Image size={15} /> Screens
              </button>
              {p.homepage && p.pics?.embed !== false && (
                <button className={mode === 'live' ? 'on' : ''} aria-pressed={mode === 'live'} onClick={() => setMode('live')}>
                  <Play size={13} /> Try it live
                </button>
              )}
            </div>
            {p.homepage && (
              <a className="btn ghost sm" href={p.homepage} target="_blank" rel="noopener noreferrer">
                {hostOf(p.homepage)} <External size={14} />
              </a>
            )}
          </div>

          {mode === 'gallery' ? (
            <div className="gallery">
              <div className="gallery-stage">
                {cur.kind === 'tour' ? <div className="tour" key={cur.src} tabIndex={0}><img src={cur.src} alt={cur.label} /></div> : cur.kind === 'shot' ? <ShotImg key={cur.src} src={cur.src} alt={cur.label} /> : <img key={cur.src} src={cur.src} alt={cur.label} />}
                {at > 0 && (
                  <button className="nav prev" onClick={() => setIdx(at - 1)} aria-label="Previous">
                    <Chevron dir="left" />
                  </button>
                )}
                {at < media.length - 1 && (
                  <button className="nav next" onClick={() => setIdx(at + 1)} aria-label="Next">
                    <Chevron />
                  </button>
                )}
                <span className="media-label">{cur.label}</span>
              </div>
              <div className="thumbs">
                {media.map((m, i) => (
                  <button key={m.src} className={'thumb' + (i === at ? ' on' : '')} aria-label={`Picture ${i + 1} of ${media.length}`} aria-pressed={i === at} onClick={() => setIdx(i)}>
                    <img src={m.src} alt="" loading="lazy" />
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="live">
              <iframe src={p.homepage} title={`${p.name} live`} sandbox="allow-scripts allow-same-origin allow-forms allow-popups" />
              <p className="muted small">
                {p.pics?.embed ? 'Running right here.' : 'Some sites refuse to load inside other pages.'} If it's blank, <a href={p.homepage} target="_blank" rel="noopener noreferrer">open it in a new tab</a>.
              </p>
            </div>
          )}
        </section>

        {/* ---------------- info: what it is / what it does ---------------- */}
        <section className="sheet-info">
          <a className="owner-row" href={`https://github.com/${p.owner}`} target="_blank" rel="noopener noreferrer">
            <img src={avatar(p, 64)} alt="" />
            <div>
              <strong>{p.owner}</strong>
              <span className="muted"> / {p.name}</span>
              {p.postedBy && <div className="muted small">posted by {p.postedBy} · {timeAgo(p.postedAt)}</div>}
            </div>
          </a>

          <h2 className="pitch">{p.pitch || p.description || p.name}</h2>
          {p.pitch && p.description && p.description !== p.pitch && <p className="desc">{p.description}</p>}

          <div className="facts">
            {p.stars != null && (
              <span>
                <Star size={14} /> {compact(p.stars)} stars
              </span>
            )}
            {p.forks != null && (
              <span>
                <Fork size={14} /> {compact(p.forks)}
              </span>
            )}
            {p.language && (
              <span>
                <i className="lang-dot" style={{ background: langColor(p.language) }} /> {p.language}
              </span>
            )}
            {p.license && <span>{p.license}</span>}
            {p.pushedAt && <span>updated {timeAgo(p.pushedAt)}</span>}
          </div>

          {p.topics.length > 0 && (
            <div className="topics">
              {p.topics.slice(0, 8).map((t) => (
                <span key={t} className="topic">#{t}</span>
              ))}
            </div>
          )}

          <div className="actions">
            <button className={'act' + (liked ? ' on like' : '')} aria-pressed={liked} onClick={() => social.toggleLike(p.id)}>
              <Heart filled={liked} /> {liked ? 'Liked' : 'Like'}
            </button>
            <button className={'act' + (saved ? ' on save' : '')} aria-pressed={saved} onClick={() => social.toggleSave(p)}>
              <Bookmark filled={saved} /> {saved ? 'Saved' : 'Save'}
            </button>
            <button className="act" aria-label={`Comments (${comments.length})`} onClick={() => setTab('comments')}>
              <Chat /> {comments.length || ''}
            </button>
            <button className="act" onClick={() => copy(location.href, 'link')}>
              <Share /> {copied === 'link' ? 'Copied!' : 'Share'}
            </button>
          </div>

          <div className="cta-row">
            {p.homepage && (
              <a className="btn primary" href={p.homepage} target="_blank" rel="noopener noreferrer">
                Open the product <External size={15} />
              </a>
            )}
            <button className="btn" onClick={() => { setTab('make'); setWrite(true); tabs.current?.scrollIntoView({ block: 'start' }) }}>
              <Sparkle size={15} /> Make your own
            </button>
            <a className="btn" href={`https://github.com/${p.id}`} target="_blank" rel="noopener noreferrer">
              View code <External size={15} />
            </a>
          </div>

          <div className="info-tabs" ref={tabs}>
            <button className={tab === 'about' ? 'on' : ''} aria-pressed={tab === 'about'} onClick={() => setTab('about')}>About</button>
            <button className={tab === 'make' ? 'on' : ''} aria-pressed={tab === 'make'} onClick={() => { setTab('make'); setWrite(false) }}>Make yours</button>
            <button className={tab === 'contribute' ? 'on' : ''} aria-pressed={tab === 'contribute'} onClick={() => setTab('contribute')}>Contribute</button>
            <button className={tab === 'comments' ? 'on' : ''} aria-pressed={tab === 'comments'} onClick={() => setTab('comments')}>
              Comments{comments.length ? ` (${comments.length})` : ''}
            </button>
          </div>

          <div className="tab-body">
            {tab === 'about' &&
              (readme === undefined ? (
                <p className="muted">Loading README…</p>
              ) : readme === null ? (
                <p className="muted">No README found.</p>
              ) : (
                <div className="readme" dangerouslySetInnerHTML={{ __html: readmeHtml }} />
              ))}

            {tab === 'make' && <MakeYourOwn p={p} write={write} />}

            {tab === 'contribute' && <Contribute p={p} copy={copy} copied={copied} />}

            {tab === 'comments' && <Comments id={p.id} />}
          </div>
        </section>
      </div>
    </div>
  )
}

function Contribute({ p, copy, copied }: { p: Project; copy: (t: string, w: string) => void; copied: string | null }) {
  const [issues, setIssues] = useState<Issue[] | null | 'error'>(null)
  useEffect(() => {
    ;(p.pics ? catalogIssues(p.id) : goodFirstIssues(p.id)).then(setIssues).catch(() => setIssues('error'))
  }, [p.id])
  const clone = `git clone https://github.com/${p.id}.git`

  return (
    <div className="contribute">
      <div className="claude-teaser">
        <Sparkle size={18} />
        <div>
          <strong>Contribute from your phone</strong>
          <p className="muted small">Coming soon: pick an issue, describe the fix, and let Claude Code make the change and open the pull request for you.</p>
        </div>
      </div>

      <h4>Start in one tap</h4>
      <div className="quick-links">
        <a className="btn sm" href={`https://github.com/${p.id}/fork`} target="_blank" rel="noopener noreferrer">
          <Fork size={14} /> Fork
        </a>
        <a className="btn sm" href={`https://github.dev/${p.id}`} target="_blank" rel="noopener noreferrer">
          Edit in browser <External size={13} />
        </a>
        <a className="btn sm" href={`https://codespaces.new/${p.id}`} target="_blank" rel="noopener noreferrer">
          Codespace <External size={13} />
        </a>
        <a className="btn sm" href={`https://github.com/${p.id}/blob/HEAD/CONTRIBUTING.md`} target="_blank" rel="noopener noreferrer">
          Contributing guide <External size={13} />
        </a>
      </div>
      <button className="code-line" onClick={() => copy(clone, 'clone')}>
        <code>{clone}</code>
        <span>{copied === 'clone' ? 'Copied!' : <Copy size={14} />}</span>
      </button>

      <h4>Good first issues</h4>
      {issues === null && <p className="muted">Looking for beginner-friendly issues…</p>}
      {issues === 'error' && <p className="muted">Couldn't load issues right now. <a href={`https://github.com/${p.id}/issues`} target="_blank" rel="noopener noreferrer">Browse issues on GitHub</a>.</p>}
      {Array.isArray(issues) && issues.length === 0 && (
        <p className="muted">
          No issues labelled “good first issue” or “help wanted” right now.{' '}
          <a href={`https://github.com/${p.id}/issues`} target="_blank" rel="noopener noreferrer">See all issues</a>
        </p>
      )}
      {Array.isArray(issues) && (
        <ul className="issues">
          {issues.map((i) => (
            <li key={i.number}>
              <a href={i.url} target="_blank" rel="noopener noreferrer">
                <span className="issue-title">{i.title}</span>
                <span className="muted small">
                  #{i.number} · {timeAgo(i.createdAt)} · {i.comments} comments
                </span>
                <span className="issue-labels">
                  {i.labels.slice(0, 3).map((l) => (
                    <span key={l} className="label">{l}</span>
                  ))}
                </span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function Comments({ id }: { id: string }) {
  const { comments, addComment } = useSocial()
  const [text, setText] = useState('')
  const list = comments[id] ?? []
  return (
    <div className="comments">
      {list.length === 0 && <p className="muted">No comments yet. Tried it? Say what you thought.</p>}
      {list.map((c) => (
        <div key={c.id} className="comment">
          <div className="avatar-dot">{c.author[0].toUpperCase()}</div>
          <div>
            <strong>{c.author}</strong> <span className="muted small">{timeAgo(c.at)}</span>
            <p>{c.text}</p>
          </div>
        </div>
      ))}
      <form
        className="comment-form"
        onSubmit={(e) => {
          e.preventDefault()
          if (!text.trim()) return
          addComment(id, text.trim())
          setText('')
        }}
      >
        <input aria-label="Add a comment" value={text} onChange={(e) => setText(e.target.value)} placeholder="Add a comment…" />
        <button className="btn primary sm" disabled={!text.trim()}>Post</button>
      </form>
    </div>
  )
}
