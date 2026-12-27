export function compact(n?: number): string {
  if (n == null) return '–'
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1).replace(/\.0$/, '') + 'm'
  if (n >= 1_000) return (n / 1_000).toFixed(1).replace(/\.0$/, '') + 'k'
  return String(n)
}

export function timeAgo(iso?: string): string {
  if (!iso) return ''
  const s = (Date.now() - new Date(iso).getTime()) / 1000
  if (s < 60) return 'just now'
  const m = s / 60, h = m / 60, d = h / 24
  if (m < 60) return `${Math.floor(m)}m ago`
  if (h < 24) return `${Math.floor(h)}h ago`
  if (d < 30) return `${Math.floor(d)}d ago`
  if (d < 365) return `${Math.floor(d / 30)}mo ago`
  return `${Math.floor(d / 365)}y ago`
}

export function hostOf(url?: string): string {
  if (!url) return ''
  try {
    return new URL(url).host.replace(/^www\./, '')
  } catch {
    return url
  }
}

const LANG_COLORS: Record<string, string> = {
  TypeScript: '#3178c6',
  JavaScript: '#f1e05a',
  Python: '#3572A5',
  Go: '#00ADD8',
  Rust: '#dea584',
  'C#': '#178600',
  'C++': '#f34b7d',
  Java: '#b07219',
  Kotlin: '#A97BFF',
  Swift: '#F05138',
  Dart: '#00B4AB',
  Ruby: '#701516',
  PHP: '#4F5D95',
  Vue: '#41b883',
  Svelte: '#ff3e00',
  Clojure: '#db5855',
  Elixir: '#6e4a7e',
  Shell: '#89e051',
}
export const langColor = (l?: string) => (l && LANG_COLORS[l]) || '#9a9aa6'

/** One short sentence for a card: no emoji, no repeated project name, no trailing clauses. */
export function briefPitch(text: string, name: string, max = 90): string {
  const loose = name.replace(/[^\p{L}\p{N}]+/gu, ' ').trim().split(' ').join('[^\\p{L}\\p{N}]*')
  let s = text
    .replace(/:[a-z0-9_+-]+:/g, ' ')
    .replace(/[\p{Extended_Pictographic}\p{Regional_Indicator}\uFE0F\u200D]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (loose) s = s.replace(new RegExp(`^${loose}\\s*(?:is (?:an? |the )?|:\\s*|[-–—|]\\s+)`, 'iu'), '')
  const sentences = s.split(/(?<=[.!?])(?<!\b(?:e\.g|i\.e|vs)\.)\s+(?=\p{Lu})|(?<=[。！？])/u)
  let out = sentences.shift() ?? ''
  while (out.length < 25 && sentences.length) out += ' ' + sentences.shift()
  if (out.length > max) {
    const cut = out.slice(0, max)
    const clause = Math.max(...[', ', '; ', ' — ', ' – ', ' - ', ' (', ': '].map((c) => cut.lastIndexOf(c)))
    out = clause > max / 2 ? cut.slice(0, clause) : cut.slice(0, cut.lastIndexOf(' ') > 0 ? cut.lastIndexOf(' ') : max) + '…'
  }
  return out.charAt(0).toUpperCase() + out.slice(1)
}
