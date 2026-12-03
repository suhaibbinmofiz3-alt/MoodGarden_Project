const rnd = (a, b) => a + Math.random() * (b - a)
const TAU = Math.PI * 2

export const CLEAR = { kind: 'clear', wind: 0.5, dim: 0, color: '#F4A6BE', label: 'Clear skies' }
export const WEATHER = {
  joy: { kind: 'sunny', wind: 0.8, dim: 0, color: '#F4A6BE', label: 'Sunny spell: joyful lately' },
  love: { kind: 'petals', wind: 1, dim: 0, color: '#F29BB5', label: 'Petal breeze: tender lately' },
  calm: { kind: 'petals', wind: 0.8, dim: 0, color: '#B7ADEB', label: 'Gentle breeze: calm lately' },
  sad: { kind: 'rain', wind: 0.8, dim: 0.18, color: '#F4A6BE', label: 'Light rain: heavy moods lately' },
  angry: { kind: 'storm', wind: 2.4, dim: 0.38, color: '#F4A6BE', label: 'Thunderstorm: fired up lately' },
  anxious: { kind: 'wind', wind: 2.6, dim: 0.08, color: '#D9A441', label: 'Gusty wind: restless lately' },
  tired: { kind: 'fog', wind: 0.3, dim: 0.1, color: '#F4A6BE', label: 'Morning fog: drained lately' },
}
export const PREVIEW_ORDER = ['clear', 'joy', 'love', 'calm', 'sad', 'angry', 'anxious', 'tired']

export function weatherFor(key) {
  return key === 'clear' ? CLEAR : WEATHER[key] || CLEAR
}

export function nightFactor(hour) {
  if (hour >= 20 || hour < 5) return 1
  if (hour >= 17) return (hour - 17) / 3
  if (hour < 7) return 1 - (hour - 5) / 2
  return 0
}

export function createEffects() {
  let weather = CLEAR
  let W = 0
  let H = 0
  let drops = []
  let petals = []
  let clouds = []
  let stars = []
  let flies = []
  let butterflies = []
  let bursts = []
  let flash = 0
  let nextFlash = 4

  const newPetal = initial => ({
    x: rnd(-0.1, 1.1) * W,
    y: initial ? Math.random() * H : -10,
    vy: rnd(25, 55),
    p: rnd(0, TAU),
    s: rnd(3, 6),
    r: rnd(0, TAU),
    c: weather.color,
  })

  function populate() {
    const k = weather.kind
    const nDrops = k === 'rain' ? 110 : k === 'storm' ? 200 : 0
    drops = Array.from({ length: nDrops }, () => ({ x: rnd(-0.1, 1.1) * W, y: Math.random() * H, v: rnd(520, 820), l: rnd(10, 22) }))
    const nPetals = k === 'petals' ? 36 : k === 'wind' ? 30 : 0
    petals = Array.from({ length: nPetals }, () => newPetal(true))
    const nButterflies = k === 'sunny' || k === 'petals' ? 5 : 0
    butterflies = Array.from({ length: nButterflies }, (_, i) => ({
      x: Math.random() * W, y: rnd(0.3, 0.7) * H, tx: Math.random() * W, ty: rnd(0.3, 0.75) * H,
      p: rnd(0, TAU), c: ['#F2B84B', '#E58AA5', '#9A8FD1', '#5F9BD0', '#F2B84B'][i % 5],
    }))
  }

  function reset(w, h) {
    W = w
    H = h
    stars = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random() * 0.55, p: rnd(0, TAU), s: rnd(0.6, 1.6) }))
    clouds = Array.from({ length: 5 }, () => ({ x: Math.random() * w, y: rnd(0.08, 0.36) * h, s: rnd(0.7, 1.5), v: rnd(4, 12) }))
    flies = Array.from({ length: 14 }, () => ({ x: Math.random() * w, y: rnd(0.55, 0.92) * h, p: rnd(0, TAU), s: rnd(0.3, 0.8) }))
    populate()
  }

  function setWeather(def) {
    weather = def
    populate()
  }

  function windAt(t) {
    return weather.wind * (1 + 0.35 * Math.sin(t * 0.7) + (weather.kind === 'wind' ? 0.4 * Math.sin(t * 1.9) : 0))
  }

  function burst(x, y, color, n = 18) {
    for (let i = 0; i < n; i++) {
      const life = rnd(1, 1.8)
      bursts.push({ x, y, vx: rnd(-90, 90), vy: rnd(-160, -40), life, max: life, s: rnd(3, 5), r: rnd(0, TAU), vr: rnd(-5, 5), c: color })
    }
  }

  function update(dt, t) {
    const wind = windAt(t)
    clouds.forEach(c => {
      c.x += c.v * dt * (0.5 + wind)
      if (c.x > W + 80) c.x = -80
    })
    drops.forEach(d => {
      d.y += d.v * dt
      d.x += wind * 50 * dt
      if (d.y > H) { d.y = -20; d.x = rnd(-0.1, 1.1) * W }
    })
    petals.forEach(p => {
      p.y += p.vy * dt * (weather.kind === 'wind' ? 0.5 : 1)
      p.x += (30 + 70 * wind) * dt + Math.sin(t * 1.5 + p.p) * 20 * dt
      p.r += dt * 2
      if (p.x > W + 20 || p.y > H) Object.assign(p, newPetal(false), { x: -20 })
    })
    butterflies.forEach(b => {
      b.p += dt * 18
      b.x += (b.tx - b.x) * dt * 0.8 + Math.sin(t * 3 + b.p * 0.1) * 12 * dt
      b.y += (b.ty - b.y) * dt * 0.8 + Math.cos(t * 2.4 + b.p * 0.1) * 12 * dt
      if (Math.hypot(b.tx - b.x, b.ty - b.y) < 24) { b.tx = Math.random() * W; b.ty = rnd(0.3, 0.78) * H }
    })
    flies.forEach(f => {
      f.x += Math.sin(t * f.s + f.p) * 14 * dt
      f.y += Math.cos(t * f.s * 1.3 + f.p) * 10 * dt
    })
    bursts = bursts.filter(b => b.life > 0)
    bursts.forEach(b => {
      b.vy += 120 * dt
      b.x += b.vx * dt
      b.y += b.vy * dt
      b.r += b.vr * dt
      b.life -= dt
    })
    if (weather.kind === 'storm') {
      nextFlash -= dt
      if (nextFlash <= 0) { flash = 1; nextFlash = rnd(3, 8) }
    }
    flash = Math.max(0, flash - dt * 2.5)
  }

  function drawBack(ctx, theme, night, t, hour) {
    if (night > 0.3) {
      stars.forEach(s => {
        ctx.fillStyle = `rgba(255,255,255,${(0.35 + 0.35 * Math.sin(t * 1.5 + s.p)) * night})`
        ctx.beginPath()
        ctx.arc(s.x * W, s.y * H, s.s, 0, TAU)
        ctx.fill()
      })
    }
    const phase = ((hour - 6 + 24) % 24) / 12
    const isSun = phase <= 1
    const u = isSun ? phase : phase - 1
    const x = W * (0.08 + 0.84 * u)
    const y = H * (0.5 - 0.38 * Math.sin(Math.PI * u))
    const r = Math.max(22, W * 0.035)
    const hidden = weather.kind === 'storm' || (weather.kind === 'rain' && isSun)
    if (!hidden) {
      const glow = ctx.createRadialGradient(x, y, r * 0.3, x, y, r * 3.2)
      glow.addColorStop(0, isSun ? 'rgba(255,236,170,0.55)' : 'rgba(210,225,255,0.35)')
      glow.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.fillStyle = glow
      ctx.beginPath()
      ctx.arc(x, y, r * 3.2, 0, TAU)
      ctx.fill()
      ctx.fillStyle = isSun ? theme.sun : '#E8EEF8'
      ctx.beginPath()
      ctx.arc(x, y, r, 0, TAU)
      ctx.fill()
      if (!isSun) {
        ctx.fillStyle = 'rgba(150,165,195,0.45)'
        ;[[-0.3, -0.2, 0.22], [0.25, 0.1, 0.17], [-0.05, 0.38, 0.12]].forEach(([dx, dy, cr]) => {
          ctx.beginPath()
          ctx.arc(x + dx * r, y + dy * r, cr * r, 0, TAU)
          ctx.fill()
        })
      }
    }
    if (weather.kind === 'sunny' && isSun && night < 0.5) {
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(t * 0.05)
      ctx.fillStyle = 'rgba(255,236,170,0.1)'
      for (let i = 0; i < 9; i++) {
        ctx.rotate(TAU / 9)
        ctx.beginPath()
        ctx.moveTo(0, 0)
        ctx.lineTo(W * 0.9, -H * 0.05)
        ctx.lineTo(W * 0.9, H * 0.05)
        ctx.closePath()
        ctx.fill()
      }
      ctx.restore()
    }
    const stormy = weather.kind === 'rain' || weather.kind === 'storm'
    const cloudColor = stormy ? `rgba(92,102,124,${0.85 - 0.3 * night})` : `rgba(255,255,255,${0.55 - 0.35 * night})`
    ctx.fillStyle = cloudColor
    clouds.forEach(c => {
      const s = c.s
      ;[[0, 0, 38, 14], [-26, 4, 26, 11], [28, 5, 28, 11], [4, -8, 26, 13]].forEach(([dx, dy, rx, ry]) => {
        ctx.beginPath()
        ctx.ellipse(c.x + dx * s, c.y + dy * s, rx * s, ry * s, 0, 0, TAU)
        ctx.fill()
      })
    })
  }

  function drawFront(ctx, night, t) {
    if (weather.kind === 'fog') {
      for (let i = 0; i < 3; i++) {
        const y = H * (0.5 + i * 0.12)
        const g = ctx.createLinearGradient(0, y - 60, 0, y + 60)
        const a = 0.28 + 0.1 * Math.sin(t * 0.3 + i)
        g.addColorStop(0, 'rgba(235,240,245,0)')
        g.addColorStop(0.5, `rgba(235,240,245,${a})`)
        g.addColorStop(1, 'rgba(235,240,245,0)')
        ctx.fillStyle = g
        ctx.fillRect(0, y - 60, W, 120)
      }
    }
    if (drops.length) {
      ctx.strokeStyle = 'rgba(190,215,255,0.55)'
      ctx.lineWidth = 1.2
      ctx.beginPath()
      drops.forEach(d => {
        ctx.moveTo(d.x, d.y)
        ctx.lineTo(d.x - 3, d.y + d.l)
      })
      ctx.stroke()
    }
    petals.forEach(p => {
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(p.r)
      ctx.fillStyle = p.c
      ctx.globalAlpha = 0.85
      ctx.beginPath()
      ctx.ellipse(0, 0, p.s, p.s * 0.55, 0, 0, TAU)
      ctx.fill()
      ctx.restore()
    })
    butterflies.forEach(b => {
      const flap = 0.25 + 0.75 * Math.abs(Math.sin(b.p))
      ctx.save()
      ctx.translate(b.x, b.y)
      ctx.fillStyle = b.c
      ;[-1, 1].forEach(side => {
        ctx.beginPath()
        ctx.ellipse(side * 5 * flap, -2, 6 * flap, 8, side * 0.4, 0, TAU)
        ctx.fill()
      })
      ctx.fillStyle = 'rgba(40,30,30,0.8)'
      ctx.fillRect(-0.8, -6, 1.6, 12)
      ctx.restore()
    })
    if (night > 0.5) {
      flies.forEach(f => {
        const a = (0.5 + 0.5 * Math.sin(t * 2 + f.p)) * night
        ctx.save()
        ctx.shadowColor = 'rgba(255,240,150,1)'
        ctx.shadowBlur = 10
        ctx.fillStyle = `rgba(255,240,150,${a})`
        ctx.beginPath()
        ctx.arc(f.x, f.y, 2, 0, TAU)
        ctx.fill()
        ctx.restore()
      })
    }
    bursts.forEach(b => {
      ctx.save()
      ctx.translate(b.x, b.y)
      ctx.rotate(b.r)
      ctx.globalAlpha = Math.max(0, b.life / b.max)
      ctx.fillStyle = b.c
      ctx.beginPath()
      ctx.ellipse(0, 0, b.s, b.s * 0.55, 0, 0, TAU)
      ctx.fill()
      ctx.restore()
    })
    if (flash > 0) {
      ctx.fillStyle = `rgba(255,255,255,${flash * 0.6})`
      ctx.fillRect(0, 0, W, H)
    }
  }

  return { reset, setWeather, update, drawBack, drawFront, burst, windAt, get weather() { return weather } }
}
