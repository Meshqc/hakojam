import { useEffect, useState, type ReactNode } from 'react'

/** Views of the museum garden, rendered from the 3D scene in src/museum. */
export type Sky = 'afternoon' | 'dusk' | 'morning' | 'night'
const files = import.meta.glob<string>('../assets/garden/*.webp', { eager: true, import: 'default', query: '?url' })
const view = (sky: Sky, tall = false) => files[`../assets/garden/${sky}${tall ? '-tall' : ''}.webp`]
const SKIES: Sky[] = ['afternoon', 'dusk', 'morning', 'night']

/** The front garden: each tab is a different time of day. Skies load when first needed, then cross-fade. */
export function Garden({ sky, children }: { sky: Sky; children: ReactNode }) {
  const [seen, setSeen] = useState<Sky[]>([sky])
  const [ready, setReady] = useState<Sky[]>([])
  useEffect(() => setSeen((s) => (s.includes(sky) ? s : [...s, sky])), [sky])
  // keep showing the last sky until the new one has arrived
  const [shown, setShown] = useState<Sky>(sky)
  useEffect(() => { if (ready.includes(sky)) setShown(sky) }, [sky, ready])

  return (
    <section className={`garden ${shown}`}>
      <div className="garden-view" aria-hidden>
        {SKIES.filter((s) => seen.includes(s)).map((s) => (
          <picture key={s} className={(s === shown ? 'on' : '') + (ready.length < 2 && s === shown ? ' first' : '')}>
            <source media="(max-width: 700px)" srcSet={view(s, true)} />
            <img src={view(s)} alt="" onLoad={() => setReady((r) => (r.includes(s) ? r : [...r, s]))} />
          </picture>
        ))}
        <div className="petals">{Array.from({ length: 12 }, (_, i) => <i key={i} />)}</div>
      </div>
      {children}
    </section>
  )
}
