import { useCallback, useEffect, useState } from 'react'

export type Theme = 'light' | 'dark'
const KEY = 'rf:theme' // also read by the inline script in index.html, before first paint
const system = () => matchMedia('(prefers-color-scheme: dark)')

function stored(): Theme | null {
  try {
    const t = localStorage.getItem(KEY)
    return t === 'light' || t === 'dark' ? t : null
  } catch {
    return null
  }
}

/** Follows the device until someone picks a theme, then remembers their choice. */
export function useTheme(): [Theme, () => void] {
  const [picked, setPicked] = useState(stored)
  const [device, setDevice] = useState<Theme>(() => (system().matches ? 'dark' : 'light'))
  const theme = picked ?? device

  useEffect(() => {
    const m = system()
    const f = () => setDevice(m.matches ? 'dark' : 'light')
    m.addEventListener('change', f)
    return () => m.removeEventListener('change', f)
  }, [])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  const toggle = useCallback(() => {
    const next = theme === 'dark' ? 'light' : 'dark'
    setPicked(next)
    try { localStorage.setItem(KEY, next) } catch { /* private mode */ }
  }, [theme])

  return [theme, toggle]
}
