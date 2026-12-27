import { useEffect, useRef, useState } from 'react'
import { picture } from '../catalog'
import { avatar, getCover, ogImage, peekCover } from '../github'
import { useSocial } from '../social'
import type { Project } from '../types'
import { compact, hostOf } from '../util'
import { Chat, Heart, Star } from './Icons'

/** Cover = the project's own cover if posted with one, else the robot's picture, else the first real screenshot in its README, else GitHub's card. */
function useCover(p: Project) {
  const ref = useRef<HTMLDivElement>(null)
  const initial = p.cover ?? picture(p, 'card') ?? peekCover(p.id)
  const [src, setSrc] = useState<string | null | undefined>(initial === null ? ogImage(p.id) : initial)

  useEffect(() => {
    if (src !== undefined) return
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        io.disconnect()
        getCover(p.id)
          .then((c) => setSrc(c ?? ogImage(p.id)))
          .catch(() => setSrc(ogImage(p.id)))
      },
      { rootMargin: '600px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [p.id, src])

  return { ref, src, fallback: () => setSrc((s) => (s === ogImage(p.id) ? s : ogImage(p.id))) }
}

export function Card({ p, onOpen }: { p: Project; onOpen: (p: Project) => void }) {
  const { likes, toggleLike, comments } = useSocial()
  const { ref, src, fallback } = useCover(p)
  const liked = !!likes[p.id]
  const nComments = comments[p.id]?.length ?? 0

  return (
    <article className="card" onClick={() => onOpen(p)}>
      <div className="frame">
        <div className="card-media" ref={ref}>
          {src ? <img
              src={src}
              alt=""
              loading="lazy"
              style={!p.cover && p.pics ? { aspectRatio: p.pics.ratio } : undefined}
              onError={fallback}
              onLoad={(e) => {
                const { naturalWidth: w, naturalHeight: h } = e.currentTarget
                if (!p.pics && (w < 300 || h < 180 || w / h > 4)) fallback() // too small, or a strip banner
              }}
            /> : <div className="skeleton" />}
        </div>
      </div>
      <div className="card-body">
        <h3 className="card-name">{p.name}</h3>
        <p className="card-pitch">{p.pitch || p.description || 'No description yet.'}</p>
        {(p.homepage || p.postedBy) && (
          <div className="card-live">
            {p.homepage && <span><i /> {hostOf(p.homepage)}</span>}
            {p.postedBy && <span className="posted-chip">posted by {p.postedBy}</span>}
          </div>
        )}
        <div className="card-meta">
          <span className="owner">
            <img src={avatar(p, 40)} alt="" loading="lazy" />
            {p.owner}
          </span>
          <span className="card-stats">
            {nComments > 0 && (
              <span className="stat">
                <Chat size={14} /> {nComments}
              </span>
            )}
            {p.stars != null && (
              <span className="stat">
                <Star size={14} /> {compact(p.stars)}
              </span>
            )}
            <button
              className={'like-btn' + (liked ? ' on' : '')}
              aria-label={liked ? 'Unlike' : 'Like'}
              onClick={(e) => {
                e.stopPropagation()
                toggleLike(p.id)
              }}
            >
              <Heart size={16} filled={liked} />
            </button>
          </span>
        </div>
      </div>
    </article>
  )
}
