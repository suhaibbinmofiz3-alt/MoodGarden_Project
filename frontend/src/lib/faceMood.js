export const SCAN_SECONDS = 10
export const FILL_FLOWERS = 40
export const NO_FACE_LIMIT = 8

const SMOOTH = 0.2
const SWITCH_AFTER = 0.4
const THRESHOLDS = { joy: 0.4, sad: 0.35, tired: 0.45, angry: 0.4, anxious: 0.45 }

export const LABELS = { joy: 'happy', sad: 'sad', tired: 'tired', angry: 'angry', anxious: 'restless', calm: 'calm' }

const clamp = (v, a, b) => Math.min(b, Math.max(a, v))

export function scoreMoods(categories) {
  const s = {}
  for (const c of categories) s[c.categoryName] = c.score
  const g = n => s[n] ?? 0
  const avg = (a, b) => (g(a) + g(b)) / 2
  return {
    joy: clamp(avg('mouthSmileLeft', 'mouthSmileRight') * 1.8 + avg('cheekSquintLeft', 'cheekSquintRight') * 0.3, 0, 1),
    sad: clamp(avg('mouthFrownLeft', 'mouthFrownRight') * 2.2 + g('browInnerUp') * 1.2 + avg('mouthPressLeft', 'mouthPressRight') * 0.2, 0, 1),
    tired: clamp(avg('eyeBlinkLeft', 'eyeBlinkRight') * 1.5 + g('jawOpen') * 0.6, 0, 1),
    angry: clamp(avg('browDownLeft', 'browDownRight') * 1.6 + avg('noseSneerLeft', 'noseSneerRight') * 1.2 + avg('mouthPressLeft', 'mouthPressRight') * 0.5, 0, 1),
    anxious: clamp(avg('eyeWideLeft', 'eyeWideRight') * 1.6 + g('browInnerUp') * 0.5 + avg('mouthStretchLeft', 'mouthStretchRight') * 0.8, 0, 1),
  }
}

function classify(scores) {
  let best = 'calm'
  let margin = 0
  for (const mood of Object.keys(THRESHOLDS)) {
    const over = scores[mood] - THRESHOLDS[mood]
    if (over > margin) { best = mood; margin = over }
  }
  return best
}

export class MoodTracker {
  constructor() {
    this.smooth = { joy: 0, sad: 0, tired: 0, angry: 0, anxious: 0 }
    this.current = 'calm'
    this.pending = null
    this.elapsed = 0
    this.stats = {}
    this.timeline = []
  }

  push(raw, dt) {
    for (const k of Object.keys(this.smooth)) this.smooth[k] += (raw[k] - this.smooth[k]) * SMOOTH
    const candidate = classify(this.smooth)
    if (candidate === this.current) {
      this.pending = null
    } else if (this.pending && this.pending.label === candidate) {
      this.pending.t += dt
      if (this.pending.t >= SWITCH_AFTER) { this.current = candidate; this.pending = null }
    } else {
      this.pending = { label: candidate, t: dt }
    }

    this.elapsed += dt
    const m = this.current
    const st = this.stats[m] || (this.stats[m] = { seconds: 0, strength: 0, n: 0 })
    st.seconds += dt
    st.strength += m === 'calm' ? 0.5 : this.smooth[m]
    st.n += 1

    const last = this.timeline[this.timeline.length - 1]
    if (last && last.mood === m) last.seconds += dt
    else this.timeline.push({ mood: m, seconds: dt })
    return m
  }
}

export function buildPlan(stats, total = FILL_FLOWERS) {
  let moods = Object.keys(stats).filter(m => stats[m].seconds >= 1)
  if (!moods.length) moods = Object.keys(stats)
  if (!moods.length) return { groups: [], flowers: [] }

  const sum = moods.reduce((n, m) => n + stats[m].seconds, 0)
  const groups = moods.map(m => {
    const st = stats[m]
    return {
      mood: m,
      seconds: st.seconds,
      count: Math.max(1, Math.round((total * st.seconds) / sum)),
      level: clamp(Math.round(1 + (st.strength / st.n) * 4), 1, 5),
    }
  })

  const biggest = groups.reduce((a, b) => (b.seconds > a.seconds ? b : a))
  biggest.count = Math.max(1, biggest.count + total - groups.reduce((n, g) => n + g.count, 0))

  const queues = groups.map(g => ({
    g,
    left: g.count,
    next: 0,
  }))
  const flowers = []
  while (queues.some(q => q.left > 0)) {
    queues.forEach(q => {
      if (q.left <= 0) return
      q.left -= 1
      flowers.push({
        mood: q.g.mood,
        intensity: clamp(q.g.level + [0, 1, -1, 2, -2][q.next % 5], 1, 5),
        note: `Face scan: ${LABELS[q.g.mood]} for ${Math.round(q.g.seconds)}s`,
      })
      q.next += 1
    })
  }
  return { groups, flowers }
}
