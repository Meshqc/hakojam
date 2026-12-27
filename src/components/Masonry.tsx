import { useCallback, useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react'

/**
 * Pinterest-style wall. Items stay in one ranked list, so Tab and screen readers follow the ranking,
 * New items go to the shortest column and then stay there, so loading more never reshuffles what's on screen.
 */
export function Masonry<T>({ items, cols, keyOf, render }: { items: T[]; cols: number; keyOf: (t: T) => string; render: (t: T) => ReactNode }) {
  const list = useRef<HTMLUListElement>(null)
  const placed = useRef<{ cols: number; keys: string[]; col: number[] }>({ cols: 0, keys: [], col: [] })

  const layout = useCallback(() => {
    const ul = list.current
    if (!ul) return
    const gap = parseFloat(getComputedStyle(ul).getPropertyValue('--row')) || 0
    const cells = [...ul.children] as HTMLElement[]
    const heights = cells.map((c) => c.offsetHeight)
    const { col } = placed.current
    const bottoms = new Array<number>(cols).fill(0)
    cells.forEach((c, i) => {
      const k = (col[i] ??= bottoms.indexOf(Math.min(...bottoms)))
      c.style.setProperty('--col', String(k))
      c.style.top = `${bottoms[k]}px`
      bottoms[k] += heights[i] + gap
    })
    ul.style.height = `${Math.max(0, Math.max(...bottoms) - gap)}px`
  }, [cols])

  useLayoutEffect(() => {
    // start over for a different feed or column count; keep places when the same feed just got longer
    const was = placed.current
    const keys = items.map(keyOf)
    const grew = was.cols === cols && was.keys.length <= keys.length && was.keys.every((k, i) => k === keys[i])
    placed.current = { cols, keys, col: grew ? was.col : [] }
    layout()
    // pictures arrive at their own pace; re-stack when a card's height changes
    const ro = new ResizeObserver(layout)
    for (const c of list.current?.children ?? []) ro.observe(c)
    return () => ro.disconnect()
  }, [items, cols, keyOf, layout])

  return (
    <ul className="masonry" ref={list} style={{ '--cols': cols } as CSSProperties}>
      {items.map((t) => (
        <li key={keyOf(t)}>{render(t)}</li>
      ))}
    </ul>
  )
}
