import { avatar } from '../github'
import { useSocial } from '../social'
import type { Project } from '../types'
import { briefPitch, compact } from '../util'
import { Cover } from './Cover'
import { Bookmark, Heart, Star } from './Icons'

export function Card({ p, onOpen }: { p: Project; onOpen: (p: Project) => void }) {
  const { likes, toggleLike, saves, toggleSave } = useSocial()
  const liked = !!likes[p.id]
  const saved = !!saves[p.id]

  return (
    <article className="card">
      <Cover p={p} />
      <div className="card-body">
        <h3 className="card-name">
          {/* the link's hit area covers the whole card; Like and Save sit above it */}
          <a
            className="card-link"
            href={`#/p/${p.id}`}
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey) return // let the browser open a new tab
              e.preventDefault()
              onOpen(p)
            }}
          >
            {p.name}
          </a>
        </h3>
        <p className="card-pitch">{briefPitch(p.pitch || p.description, p.name) || 'No description yet.'}</p>
      </div>
      <div className="card-foot">
        <img className="owner-pic" src={avatar(p, 64)} alt="" loading="lazy" />
        <div className="card-by">
          <span className="owner">{p.owner}</span>
          {p.postedBy ? (
            <span className="stat">posted by {p.postedBy}</span>
          ) : p.stars != null && (
            <span className="stat">
              <Star size={12} /> {compact(p.stars)}<span className="sr-only"> stars</span>
            </span>
          )}
        </div>
        <button className={'card-act like' + (liked ? ' on' : '')} aria-label={`Like ${p.name}`} aria-pressed={liked} onClick={() => toggleLike(p.id)}>
          <Heart size={20} filled={liked} />
        </button>
        <button className={'card-act save' + (saved ? ' on' : '')} aria-label={`Save ${p.name}`} aria-pressed={saved} onClick={() => toggleSave(p)}>
          <Bookmark size={20} filled={saved} />
        </button>
      </div>
    </article>
  )
}
