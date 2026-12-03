import { moodById } from '../lib/moods'

export default function Plant({ mood, intensity = 3, animate = false }) {
  const m = moodById[mood]
  const h = 40 + intensity * 18
  const top = 142 - h
  const r = 7 + intensity * 1.6
  const stem = `M50 142 C43 ${142 - h * 0.4}, 57 ${142 - h * 0.7}, 50 ${top}`
  const leaf = (y, side, s = 1) => (
    <ellipse cx={50 + side * 11 * s} cy={y} rx={11 * s} ry={4.5 * s} fill="var(--leaf)"
      transform={`rotate(${side * -28} ${50 + side * 3} ${y})`} />
  )
  const petals = []
  if (m.petals) {
    const rx = m.spiky ? 1.4 : Math.min(r * 0.55, (Math.PI * r * 0.85) / m.petals)
    for (let i = 0; i < m.petals; i++)
      petals.push(<ellipse key={i} cx="0" cy={-r * 0.85} rx={rx} ry={m.spiky ? r * 1.1 : r * 0.9}
        fill={m.color} transform={`rotate(${(i * 360) / m.petals})`} />)
  }
  const fern = []
  if (!m.petals)
    for (let i = 0; i < intensity + 3; i++) {
      const t = (i + 1) / (intensity + 4), y = 142 - h * t, s = 1.25 - t * 0.75
      fern.push(<g key={i}>{leaf(y, -1, s)}{leaf(y, 1, s)}</g>)
    }
  return (
    <svg viewBox="0 0 100 150" className={`plant${animate ? ' grow' : ''}`} aria-label={`${m.plant}, ${m.label}`}>
      <path d={stem} stroke="var(--stem)" strokeWidth="3" fill="none" strokeLinecap="round" />
      {m.petals ? <>{leaf(142 - h * 0.3, -1)}{leaf(142 - h * 0.5, 1, 0.85)}</> : fern}
      {m.petals > 0 && (
        <g transform={`translate(50 ${top}) ${m.droop ? 'rotate(180)' : ''}`}>
          {petals}
          <circle r={r * 0.32} fill="var(--bloom-core)" />
        </g>
      )}
    </svg>
  )
}
