import type { Shelf } from '../explore'

/** Every category with its topics on one page, for people who would rather read a map than wander. */
export function AllTopics({ shelves, onPick }: { shelves: Shelf[]; onPick: (category: string, topic: string | null) => void }) {
  return (
    <div className="map">
      {shelves.map((c) => (
        <section key={c.name}>
          <h2><button onClick={() => onPick(c.name, null)}>{c.name} <span className="n">{c.count}</span></button></h2>
          <ul>
            {c.topics.map((t) => (
              <li key={t.name}><button onClick={() => onPick(c.name, t.name)}>{t.name} <span className="n">{t.count}</span></button></li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
