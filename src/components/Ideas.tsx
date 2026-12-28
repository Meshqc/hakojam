import { useMemo } from 'react'
import { picture } from '../catalog'
import { IDEAS, forIdea } from '../explore'
import { ogImage } from '../github'
import type { Project } from '../types'

const GROUPS = [...new Set(IDEAS.map((i) => i.group))]

/** Ideas to start from. Each shows a few of the projects waiting behind it. */
export function Ideas({ catalog, visit, onPick }: { catalog: Project[]; visit: number; onPick: (name: string) => void }) {
  const cards = useMemo(() => {
    const used = new Set<string>(), pictured = catalog.some((p) => p.pics)
    return IDEAS.map((idea) => {
      const all = forIdea(catalog, idea.name, visit)
      // a picture of the product tells more than a landing page, and no project should stand for two ideas if others can
      const shown = all.filter((p) => p.pics || !pictured), unused = shown.filter((p) => !used.has(p.id))
      const faces = (unused.length ? unused : shown).sort((a, b) => Number(!!b.pics?.src) - Number(!!a.pics?.src)).slice(0, 3)
      for (const p of faces) used.add(p.id)
      return { ...idea, count: all.length, faces }
    }).filter((i) => i.count)
  }, [catalog, visit])
  return (
    <div className="ideas">
      {GROUPS.map((g) => {
        const mine = cards.filter((c) => c.group === g)
        return mine.length > 0 && (
          <section key={g}>
            <h2>{g}</h2>
            <ul>
              {mine.map((i) => (
                <li key={i.name}>
                  <button className="idea" onClick={() => onPick(i.name)}>
                    <span className="idea-pics" aria-hidden>{i.faces.map((p) => <img key={p.id} src={picture(p, 'card') ?? ogImage(p.id)} alt="" loading="lazy" />)}</span>
                    <b>{i.name}</b>
                    <span className="idea-line">{i.line}</span>
                    <span className="n">{i.count} {i.count === 1 ? 'project' : 'projects'}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )
      })}
    </div>
  )
}
