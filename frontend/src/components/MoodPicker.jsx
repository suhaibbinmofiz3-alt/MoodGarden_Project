import { MOODS } from '../lib/moods'

export default function MoodPicker({ value, onChange }) {
  return (
    <div className="moods" role="radiogroup" aria-label="Mood">
      {MOODS.map(m => (
        <button type="button" key={m.id} role="radio" aria-checked={value === m.id}
          className={`mood${value === m.id ? ' on' : ''}`} style={{ '--c': m.color }}
          onClick={() => onChange(m.id)}>
          <span className="dot" />
          <strong>{m.label}</strong>
          <small>{m.plant}</small>
        </button>
      ))}
    </div>
  )
}
