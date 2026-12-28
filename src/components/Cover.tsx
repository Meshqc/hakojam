import { useEffect, useRef, useState } from 'react'
import { picture } from '../catalog'
import { getCover, ogImage, peekCover } from '../github'
import type { Project } from '../types'

const TALLEST = 3 / 4, WIDEST = 1.6
const clamp = (r: number) => Math.min(WIDEST, Math.max(TALLEST, r))

/**
 * A tall cover that leads the card. The robot's pictures come first: the README's own picture of the product, else its
 * website as it looks on a phone, which is already tall and stays readable in a narrow card. Projects the robot
 * hasn't met fall back to a README screenshot, then GitHub's own card.
 */
export function Cover({ p }: { p: Project }) {
  const box = useRef<HTMLDivElement>(null)
  const ours = p.pics && (p.pics.src ? picture(p, 'card') : picture(p, 'phone') ?? picture(p, 'card'))
  const [readme, setReadme] = useState(() => (p.cover || p.pics ? null : peekCover(p.id)))
  const [step, setStep] = useState(0)
  // known before it loads, so nothing jumps
  const [ratio, setRatio] = useState<number | null>(() => (p.cover || !p.pics ? null : !p.pics.src && p.pics.phone ? TALLEST : p.pics.ratio))
  const [loaded, setLoaded] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (readme !== undefined || !box.current) return
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        io.disconnect()
        getCover(p.id).then(setReadme).catch(() => setReadme(null))
      },
      { rootMargin: '600px' },
    )
    io.observe(box.current)
    return () => io.disconnect()
  }, [p.id, readme])

  const options = [...new Set([p.cover, ours, readme, ogImage(p.id)].filter((s): s is string => !!s))]
  const src = readme === undefined ? null : options[step]
  const next = () => {
    if (step === options.length - 1) return setFailed(true)
    setRatio(null)
    setStep(step + 1)
  }
  const onLoad = ({ naturalWidth: w, naturalHeight: h }: HTMLImageElement) => {
    if (src === readme && (w < 300 || h < 180 || w / h > 4)) return next() // too small, or a strip banner
    setRatio((r) => r ?? w / h)
    setLoaded(true)
  }

  const ready = loaded || failed
  const wide = ratio !== null && ratio > 1.9
  return (
    <div ref={box} className={'cover' + (ready ? '' : ' skeleton')} style={{ aspectRatio: ratio === null ? TALLEST : clamp(ratio) }}>
      {(failed || !ready) && <span className="cover-name" aria-hidden>{p.name}</span>}
      {!failed && src && (
        <>
          {/* very wide pictures are shown whole, over a soft copy of themselves */}
          {wide && loaded && <img className="cover-blur" src={src} alt="" />}
          <img key={src} className={wide ? 'whole' : ''} src={src} alt="" loading="lazy" onError={next} onLoad={(e) => !loaded && onLoad(e.currentTarget)} />
        </>
      )}
    </div>
  )
}
