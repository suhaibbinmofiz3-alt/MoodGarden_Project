import { useEffect, useRef, useState } from 'react'
import { moodById } from '../lib/moods'
import { readTheme } from '../lib/garden/colors'
import { drawPlant, plantHeight } from '../lib/garden/drawPlant'
import { drawSky, drawHills, drawGround } from '../lib/garden/scene'
import { createEffects, weatherFor, nightFactor, PREVIEW_ORDER } from '../lib/garden/effects'

const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const easeOutBack = x => 1 + 2.70158 * Math.pow(x - 1, 3) + 1.70158 * Math.pow(x - 1, 2)
const GROW_MS = 1100
const MAX_SHOWN = 60

function hash(id) {
  let h = 0
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0
  return (h % 6283) / 1000
}

export default function GardenCanvas({ entries, bonus = [], selectedId, onSelect, fresh, weatherMood }) {
  const wrapRef = useRef(null)
  const canvasRef = useRef(null)
  const fxRef = useRef(null)
  const live = useRef({})
  const engine = useRef({ births: new Map(), hits: [], hover: null, seeded: false, dirty: true })
  const [tip, setTip] = useState(null)
  const [preview, setPreview] = useState(-1)

  const activeKey = preview >= 0 ? PREVIEW_ORDER[preview] : weatherMood
  const weather = weatherFor(activeKey)
  live.current = { entries, bonus, selectedId, fresh, onSelect, weatherKey: activeKey }

  useEffect(() => {
    fxRef.current?.setWeather(weather)
    engine.current.dirty = true
  }, [weather])

  useEffect(() => { engine.current.dirty = true }, [entries, bonus, selectedId])

  useEffect(() => {
    const wrap = wrapRef.current
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const st = engine.current
    const fx = createEffects()
    fxRef.current = fx
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let theme = readTheme()
    let w = 0
    let h = 0
    let raf = 0
    let last = performance.now()
    let t = 0

    function resize() {
      const dpr = window.devicePixelRatio || 1
      w = wrap.clientWidth
      h = wrap.clientHeight
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      fx.reset(w, h)
      fx.setWeather(weatherFor(live.current.weatherKey))
      st.dirty = true
    }
    const ro = new ResizeObserver(resize)
    ro.observe(wrap)
    resize()

    function items(now) {
      const { entries: es, bonus: bs } = live.current
      const list = es.slice(0, MAX_SHOWN).map((e, i) => ({ ...e, row: i % 5, own: true, idx: i }))
      bs.forEach((b, i) => list.push({ ...b, row: (i + 1) % 3, own: false, idx: i }))
      let fresh_ = 0
      list.forEach(it => {
        if (!st.births.has(it.id)) {
          const initial = !st.seeded
          const delay = reduce ? -5000 : initial ? fresh_++ * 70 : 0
          st.births.set(it.id, { start: now + delay, announce: !initial || it.id === live.current.fresh, done: reduce, phase: hash(it.id) })
        }
      })
      if (list.length) st.seeded = true
      return list
    }

    function frame(now) {
      raf = requestAnimationFrame(frame)
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      if (reduce && !st.dirty) return
      st.dirty = false
      if (!reduce) { t += dt; fx.update(dt, t) }

      if (document.documentElement.dataset.theme !== theme.name) theme = readTheme()
      const d = new Date()
      const hour = d.getHours() + d.getMinutes() / 60
      const night = nightFactor(hour)
      const wx = fx.weather
      const wind = reduce ? 0 : fx.windAt(t)

      drawSky(ctx, theme, w, h, night, wx.dim)
      fx.drawBack(ctx, theme, night, t, hour)
      drawHills(ctx, theme, w, h, night)
      drawGround(ctx, theme, w, h, night)

      const pw = clamp(w * 0.09, 54, 96)
      const list = items(now).map(it => {
        const scale = (1 - it.row * 0.1) * (it.own ? 1 : 0.8)
        return { it, scale, k: (pw / 100) * scale, x: w * (0.03 + 0.88 * it.plot_x), y: h * (0.96 - it.row * 0.045) }
      })
      list.sort((a, b) => a.y - b.y)

      st.hits = []
      list.forEach(({ it, scale, k, x, y }) => {
        const birth = st.births.get(it.id)
        const age = now - birth.start
        if (age < 0) return
        const p = clamp(age / GROW_MS, 0, 1)
        const g = easeOutBack(p)
        const hovered = st.hover === it.id
        const sway = reduce ? 0 : Math.sin(t * 1.4 + birth.phase) * 0.03 * wind * (1 + (hovered ? 0.5 : 0)) + (hovered ? Math.sin(t * 9) * 0.04 : 0)
        const mood = moodById[it.mood]
        drawPlant(ctx, it.mood, it.intensity, { x, y, k, grow: g, sway, theme, glow: it.id === live.current.selectedId || hovered, alpha: it.own ? 1 : 0.92 })
        if (p >= 1 && birth.announce && !birth.done) {
          birth.done = true
          fx.burst(x, y - plantHeight(it.intensity) * k, mood.color)
        }
        if (it.own) st.hits.push({ id: it.id, x, top: y - plantHeight(it.intensity) * k, bottom: y, half: pw * scale * 0.36 })
      })

      fx.drawFront(ctx, night, t)
    }
    raf = requestAnimationFrame(frame)

    function locate(ev) {
      const r = canvas.getBoundingClientRect()
      const mx = ev.clientX - r.left
      const my = ev.clientY - r.top
      for (let i = st.hits.length - 1; i >= 0; i--) {
        const b = st.hits[i]
        if (Math.abs(mx - b.x) <= b.half && my >= b.top && my <= b.bottom) return { id: b.id, x: b.x, y: b.top }
      }
      return null
    }
    function onMove(ev) {
      const hit = locate(ev)
      const id = hit ? hit.id : null
      if (id !== st.hover) {
        st.hover = id
        st.dirty = true
        canvas.style.cursor = id ? 'pointer' : 'default'
        setTip(hit)
      }
    }
    function onLeave() {
      st.hover = null
      st.dirty = true
      setTip(null)
    }
    function onClick(ev) {
      const hit = locate(ev)
      const { selectedId: sel, onSelect: pick } = live.current
      pick(hit ? (hit.id === sel ? null : hit.id) : null)
    }
    canvas.addEventListener('pointermove', onMove)
    canvas.addEventListener('pointerleave', onLeave)
    canvas.addEventListener('click', onClick)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      canvas.removeEventListener('pointermove', onMove)
      canvas.removeEventListener('pointerleave', onLeave)
      canvas.removeEventListener('click', onClick)
    }
  }, [])


  function save() {
    canvasRef.current.toBlob(blob => {
      if (!blob) return
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = 'mood-garden.png'
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 1000)
    })
  }

  const tipEntry = tip && entries.find(e => e.id === tip.id)
  const shown = entries.slice(0, MAX_SHOWN)

  return (
    <section className="bed" ref={wrapRef} aria-label="Your garden">
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={`Your garden with ${entries.length} plants. Weather: ${weather.label}.`}
      />
      <button className="weather-chip" onClick={() => setPreview(p => (p + 1 >= PREVIEW_ORDER.length ? -1 : p + 1))}
        title="Click to preview other weather">
        {preview >= 0 ? `Preview: ${weather.label}` : weather.label}
      </button>
      <button className="snap" onClick={save}>Save picture</button>
      {entries.length === 0 && bonus.length === 0 && (
        <p className="bed-empty">Your garden is empty. Run the face scan to fill it with flowers.</p>
      )}
      {tipEntry && (
        <div className="canvas-tip" style={{ left: tip.x, top: tip.y }}>
          {moodById[tipEntry.mood].plant}, {moodById[tipEntry.mood].label.toLowerCase()}
        </div>
      )}
      <ul className="sr-only">
        {shown.map(e => (
          <li key={e.id}>
            <button onClick={() => onSelect(e.id === selectedId ? null : e.id)} aria-pressed={e.id === selectedId}>
              {moodById[e.mood].plant}, {moodById[e.mood].label.toLowerCase()}, planted {new Date(e.planted_at).toLocaleDateString()}
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
