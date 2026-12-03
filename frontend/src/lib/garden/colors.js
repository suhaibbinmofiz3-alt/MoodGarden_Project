const VARS = ['sky-a', 'sky-b', 'hill', 'soil', 'sun', 'leaf', 'stem', 'bloom-core', 'ink']

export function readTheme() {
  const cs = getComputedStyle(document.documentElement)
  const theme = { name: document.documentElement.dataset.theme }
  VARS.forEach(v => { theme[v] = cs.getPropertyValue(`--${v}`).trim() || '#888888' })
  return theme
}

export function rgb(color) {
  const m = /^rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(color)
  if (m) return [+m[1], +m[2], +m[3]]
  const h = color.replace('#', '')
  const full = h.length === 3 ? h.split('').map(c => c + c).join('') : h.slice(0, 6)
  const n = parseInt(full, 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

export function mix(a, b, t) {
  const x = rgb(a)
  const y = rgb(b)
  return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t)).join(',')})`
}

export function rgba(hex, alpha) {
  const [r, g, b] = rgb(hex)
  return `rgba(${r},${g},${b},${alpha})`
}
