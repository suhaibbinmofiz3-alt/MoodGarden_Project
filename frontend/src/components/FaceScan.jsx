import { useEffect, useRef, useState } from 'react'
import { moodById } from '../lib/moods'
import { SCAN_SECONDS, NO_FACE_LIMIT, LABELS, MoodTracker, scoreMoods, buildPlan } from '../lib/faceMood'

const MODEL = '/models/face_landmarker.task'
const WASM = '/wasm'
const PLANT_DELAY_MS = 100

function explain(e) {
  if (e?.name === 'NotAllowedError') return 'Camera permission was blocked. Allow it in the browser address bar and try again.'
  if (e?.name === 'NotFoundError') return 'No camera was found on this device.'
  if (/fetch|404|wasm|model/i.test(e?.message || '')) return 'Face detection files are missing. Run "npm run setup:face", then restart the dev server.'
  return e?.message || 'Could not start the camera.'
}

const wait = ms => new Promise(r => setTimeout(r, ms))
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`

export default function FaceScan({ onPlant, onDone }) {
  const videoRef = useRef(null)
  const stopRef = useRef(null)
  const [phase, setPhase] = useState('idle')
  const [mood, setMood] = useState(null)
  const [progress, setProgress] = useState(0)
  const [timeline, setTimeline] = useState([])
  const [note, setNote] = useState('')
  const [result, setResult] = useState(null)
  const [planted, setPlanted] = useState(0)

  useEffect(() => () => stopRef.current?.(), [])

  async function start() {
    setPhase('loading'); setNote(''); setResult(null); setMood(null); setProgress(0); setTimeline([]); setPlanted(0)
    let stream = null
    let landmarker = null
    let raf = 0
    let active = true
    const release = () => {
      active = false
      cancelAnimationFrame(raf)
      stream?.getTracks().forEach(t => t.stop())
      landmarker?.close()
      if (videoRef.current) videoRef.current.srcObject = null
      stopRef.current = null
    }
    stopRef.current = () => { release(); setPhase('idle'); setMood(null) }

    try {
      const { FaceLandmarker, FilesetResolver } = await import('@mediapipe/tasks-vision')
      const fileset = await FilesetResolver.forVisionTasks(WASM)
      landmarker = await FaceLandmarker.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: MODEL },
        runningMode: 'VIDEO',
        numFaces: 1,
        outputFaceBlendshapes: true,
      })
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: 320, height: 240 } })
      const video = videoRef.current
      video.srcObject = stream
      await video.play()
      setPhase('scanning')

      const tracker = new MoodTracker()
      let lastRun = performance.now()
      let lastTime = -1
      let noFace = 0
      let shownMood = null

      const loop = now => {
        if (!active) return
        if (now - lastRun > 100 && video.currentTime !== lastTime) {
          const dt = Math.min(0.25, (now - lastRun) / 1000)
          lastRun = now
          lastTime = video.currentTime
          const cats = landmarker.detectForVideo(video, now).faceBlendshapes?.[0]?.categories
          if (cats) {
            noFace = 0
            const m = tracker.push(scoreMoods(cats), dt)
            if (m !== shownMood) { shownMood = m; setMood(m) }
            setProgress(Math.min(1, tracker.elapsed / SCAN_SECONDS))
            setTimeline(tracker.timeline.map(s => ({ ...s })))
            setNote('')
            if (tracker.elapsed >= SCAN_SECONDS) { finish(tracker); return }
          } else {
            noFace += dt
            setNote('Look at the camera. The scan pauses until your face is visible.')
            if (noFace > NO_FACE_LIMIT) {
              release(); setPhase('idle'); setMood(null)
              setNote('No face was found for a while, so the scan stopped. Try again with better light.')
              return
            }
          }
        }
        raf = requestAnimationFrame(loop)
      }
      raf = requestAnimationFrame(loop)

      async function finish(tracker) {
        release()
        const plan = buildPlan(tracker.stats)
        setResult(plan)
        setPhase('planting')
        try {
          for (const flower of plan.flowers) {
            await onPlant(flower)
            setPlanted(n => n + 1)
            await wait(PLANT_DELAY_MS)
          }
          setPhase('done')
          onDone?.()
        } catch {
          setNote('Some flowers could not be planted. Check your connection and scan again.')
          setPhase('done')
          onDone?.()
        }
      }
    } catch (e) {
      release()
      setPhase('idle'); setMood(null)
      setNote(explain(e))
    }
  }

  const busy = phase === 'loading' || phase === 'scanning' || phase === 'planting'
  const left = Math.max(0, Math.ceil(SCAN_SECONDS - progress * SCAN_SECONDS))
  const m = mood ? moodById[mood] : null

  return (
    <section className="panel face" aria-label="Face mood scan">
      <h2>Face mood scan</h2>
      <p className="muted">
        A {SCAN_SECONDS}-second scan reads your expression and fills your garden with flowers that match the moods it sees. The analysis runs in your browser. Video is never recorded or uploaded, and only the moods are saved.
      </p>

      <video ref={videoRef} className={`cam${phase === 'scanning' ? ' show' : ''}`} muted playsInline aria-hidden="true" />

      {phase === 'scanning' && (
        <div className="scan">
          <p className="scan-now" role="status" aria-live="polite">
            <span className="dot" style={{ background: m?.color }} />
            {m ? <>Right now you look <strong>{LABELS[mood]}</strong></> : 'Reading your face…'}
          </p>
          <div className="scan-bar" role="progressbar" aria-valuemin={0} aria-valuemax={SCAN_SECONDS} aria-valuenow={Math.round(progress * SCAN_SECONDS)} aria-label="Scan progress">
            {timeline.map((s, i) => (
              <span key={i} style={{ width: `${(s.seconds / SCAN_SECONDS) * 100}%`, background: moodById[s.mood].color }} />
            ))}
          </div>
          <p className="muted">{left}s left</p>
        </div>
      )}

      {phase === 'loading' && <p className="muted" role="status">Starting the camera…</p>}

      {phase === 'planting' && result && (
        <p role="status">Planting flowers: {planted} of {result.flowers.length}</p>
      )}

      {phase === 'done' && result && (
        <div className="scan-result">
          <p role="status"><strong>Scan complete.</strong> {plural(result.flowers.length, 'flower')} added to your garden.</p>
          <ul>
            {result.groups.map(g => (
              <li key={g.mood}>
                <span className="dot" style={{ background: moodById[g.mood].color }} />
                {LABELS[g.mood]} for about {Math.round(g.seconds)}s: {plural(g.count, 'flower')}
              </li>
            ))}
          </ul>
        </div>
      )}

      {note && <p role="alert" className="error">{note}</p>}

      <div className="row">
        {!busy && <button className="btn" onClick={start}>{phase === 'done' ? 'Scan again' : `Start ${SCAN_SECONDS}-second scan`}</button>}
        {phase === 'loading' && <button className="btn" disabled>Starting…</button>}
        {phase === 'scanning' && <button className="btn ghost" onClick={() => stopRef.current?.()}>Cancel scan</button>}
      </div>
    </section>
  )
}
