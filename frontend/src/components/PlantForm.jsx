import { useState } from 'react'
import MoodPicker from './MoodPicker'
import Plant from './Plant'
import { moodById } from '../lib/moods'

export default function PlantForm({ onPlant }) {
  const [mood, setMood] = useState('calm')
  const [intensity, setIntensity] = useState(3)
  const [note, setNote] = useState('')
  const [file, setFile] = useState(null)
  const [isPublic, setIsPublic] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(e) {
    e.preventDefault(); setBusy(true); setError('')
    try {
      await onPlant({ mood, intensity, note, file, isPublic })
      setNote(''); setFile(null); setIsPublic(false); e.target.reset()
    } catch (err) {
      setError(err.message || 'Could not plant this one. Check your connection and try again.')
    } finally { setBusy(false) }
  }

  return (
    <form className="panel plant-form" onSubmit={submit}>
      <div className="form-main">
        <h2>How does today feel?</h2>
        <MoodPicker value={mood} onChange={setMood} />
        <label className="field">
          <span>How strong is it? <em>{intensity} of 5</em></span>
          <input type="range" min="1" max="5" value={intensity} onChange={e => setIntensity(+e.target.value)} />
        </label>
        <label className="field">
          <span>What's behind it? (optional)</span>
          <textarea rows="3" maxLength="1000" value={note} onChange={e => setNote(e.target.value)} />
        </label>
        <label className="field">
          <span>Add a photo (optional)</span>
          <input type="file" accept="image/png,image/jpeg,image/webp"
            onChange={e => setFile(e.target.files[0] || null)} />
        </label>
        <label className="check">
          <input type="checkbox" checked={isPublic} onChange={e => setIsPublic(e.target.checked)} />
          <span>Share with the community</span>
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn" disabled={busy}>{busy ? 'Planting…' : 'Plant it'}</button>
      </div>
      <figure className="preview" aria-live="polite">
        <Plant key={mood + intensity} mood={mood} intensity={intensity} animate />
        <figcaption>{moodById[mood].plant}</figcaption>
      </figure>
    </form>
  )
}
