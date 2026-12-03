import { moodById } from '../moods'

const clamp = (v, a, b) => Math.min(b, Math.max(a, v))

function leaf(ctx, side, height, size, color) {
  ctx.save()
  ctx.translate(side * 3, -height)
  ctx.rotate((side * -28 * Math.PI) / 180)
  ctx.beginPath()
  ctx.ellipse(side * (11 * size - 3), 0, 11 * size, 4.5 * size, 0, 0, Math.PI * 2)
  ctx.fillStyle = color
  ctx.fill()
  ctx.restore()
}

export function plantHeight(intensity) {
  return 40 + intensity * 18 + 7 + intensity * 1.6
}

export function drawPlant(ctx, mood, intensity, o) {
  const m = moodById[mood]
  const g = o.grow
  const H = (40 + intensity * 18) * g
  const r = (7 + intensity * 1.6) * clamp((g - 0.35) / 0.65, 0, 1.15)

  ctx.save()
  ctx.globalAlpha = o.alpha ?? 1
  ctx.translate(o.x, o.y)
  ctx.rotate(o.sway)
  ctx.scale(o.k, o.k)

  if (o.glow) {
    ctx.shadowColor = o.theme.sun
    ctx.shadowBlur = 22
  }
  ctx.strokeStyle = o.theme.stem
  ctx.lineWidth = 3
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.bezierCurveTo(-7, -H * 0.4, 7, -H * 0.7, 0, -H)
  ctx.stroke()
  ctx.shadowBlur = 0

  if (m.petals) {
    leaf(ctx, -1, H * 0.3, g, o.theme.leaf)
    leaf(ctx, 1, H * 0.5, 0.85 * g, o.theme.leaf)
    ctx.translate(0, -H)
    if (m.droop) ctx.rotate(Math.PI)
    if (r > 0.5) {
      const rx = m.spiky ? 1.4 : Math.min(r * 0.55, (Math.PI * r * 0.85) / m.petals)
      const ry = m.spiky ? r * 1.1 : r * 0.9
      ctx.fillStyle = m.color
      for (let i = 0; i < m.petals; i++) {
        ctx.save()
        ctx.rotate((i * Math.PI * 2) / m.petals)
        ctx.beginPath()
        ctx.ellipse(0, -r * 0.85, rx, ry, 0, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
      }
      ctx.beginPath()
      ctx.arc(0, 0, r * 0.32, 0, Math.PI * 2)
      ctx.fillStyle = o.theme['bloom-core']
      ctx.fill()
    }
  } else {
    const pairs = intensity + 3
    for (let i = 0; i < pairs; i++) {
      const t = (i + 1) / (intensity + 4)
      const s = (1.25 - t * 0.75) * g
      leaf(ctx, -1, H * t, s, o.theme.leaf)
      leaf(ctx, 1, H * t, s, o.theme.leaf)
    }
  }
  ctx.restore()
}
