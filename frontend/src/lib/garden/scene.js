import { mix } from './colors'

export function drawSky(ctx, theme, w, h, night, dim) {
  const g = ctx.createLinearGradient(0, 0, 0, h)
  g.addColorStop(0, theme['sky-a'])
  g.addColorStop(1, theme['sky-b'])
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)
  if (night > 0) {
    ctx.fillStyle = `rgba(6,12,34,${0.62 * night})`
    ctx.fillRect(0, 0, w, h)
  }
  if (dim > 0) {
    ctx.fillStyle = `rgba(28,36,54,${dim})`
    ctx.fillRect(0, 0, w, h)
  }
}

function ridge(ctx, w, h, base, amp, freq, phase, color) {
  ctx.beginPath()
  ctx.moveTo(0, h)
  for (let x = 0; x <= w + 8; x += 8) {
    const y = base - amp * (0.5 + 0.5 * Math.sin(x * freq + phase)) - amp * 0.3 * Math.sin(x * freq * 2.3 + phase * 1.7)
    ctx.lineTo(x, y)
  }
  ctx.lineTo(w, h)
  ctx.closePath()
  ctx.fillStyle = color
  ctx.fill()
}

export function drawHills(ctx, theme, w, h, night) {
  const shade = night * 0.45
  ridge(ctx, w, h, h * 0.62, h * 0.12, 0.006, 1.2, mix(mix(theme.hill, theme['sky-b'], 0.35), '#05101f', shade))
  ridge(ctx, w, h, h * 0.72, h * 0.1, 0.009, 4.1, mix(theme.hill, '#05101f', shade))
}

export function drawGround(ctx, theme, w, h, night) {
  const top = h * 0.74
  const g = ctx.createLinearGradient(0, top, 0, h)
  g.addColorStop(0, mix(theme.soil, '#ffffff', 0.12 - night * 0.1))
  g.addColorStop(1, theme.soil)
  ctx.fillStyle = g
  ctx.fillRect(0, top, w, h - top)
  ctx.strokeStyle = mix(theme.leaf, '#05101f', night * 0.5)
  ctx.lineWidth = 5
  ctx.lineCap = 'round'
  ctx.beginPath()
  for (let x = 0; x <= w; x += 10) {
    const y = top + Math.sin(x * 0.05) * 1.5
    if (x === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.stroke()
  ctx.fillStyle = mix(theme.soil, '#000000', 0.25)
  for (let i = 0; i < 40; i++) {
    const x = ((i * 97) % 1000) / 1000 * w
    const y = top + 12 + (((i * 53) % 100) / 100) * (h - top - 16)
    ctx.beginPath()
    ctx.ellipse(x, y, 2 + (i % 3), 1.5, 0, 0, Math.PI * 2)
    ctx.fill()
  }
}
