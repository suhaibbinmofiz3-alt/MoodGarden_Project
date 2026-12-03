import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { listEntries, plantMood, removeEntry, clearGarden, gardenSummary, uploadPhoto, photoUrl, saveTheme, setPublic } from '../lib/api'
import { moodById } from '../lib/moods'
import GardenCanvas from '../components/GardenCanvas'
import PlantForm from '../components/PlantForm'
import ThemeSwitcher from '../components/ThemeSwitcher'
import Feed from '../components/Feed'
import FaceScan from '../components/FaceScan'

export default function Garden() {
  const { user, signOut } = useAuth()
  const [view, setView] = useState('garden')
  const [entries, setEntries] = useState([])
  const [summary, setSummary] = useState(null)
  const [selected, setSelected] = useState(null)
  const [fresh, setFresh] = useState(null)
  const [photo, setPhoto] = useState(null)
  const [error, setError] = useState('')
  const [confirmClear, setConfirmClear] = useState(false)
  const [clearing, setClearing] = useState(false)

  const refresh = useCallback(async () => {
    try {
      const rows = await listEntries()
      setEntries(rows); setSummary(await gardenSummary(rows))
    } catch (e) { setError('Could not load your garden. Refresh to try again.') }
  }, [])
  useEffect(() => { refresh() }, [refresh])

  const current = entries.find(e => e.id === selected)
  useEffect(() => {
    setPhoto(null)
    if (current?.image_path) photoUrl(current.image_path).then(setPhoto)
  }, [current?.id])

  async function onPlant({ mood, intensity, note, file, isPublic }) {
    const imagePath = file ? await uploadPhoto(user.id, file) : null
    const row = await plantMood({ mood, intensity, note, imagePath, isPublic })
    setFresh(row.id); setSelected(row.id); await refresh()
  }
  async function onRemove() { await removeEntry(current); setSelected(null); refresh() }
  async function onClearGarden() {
    setClearing(true)
    try {
      await clearGarden()
      setSelected(null); setFresh(null); setConfirmClear(false); setError('')
      await refresh()
    } catch (e) { setError('Could not remove the garden. Try again.') }
    finally { setClearing(false) }
  }
  async function onToggleShare() {
    try { await setPublic(current, !current.is_public); await refresh() }
    catch (e) { setError('Could not change sharing. Try again.') }
  }

  const onScanFlower = useCallback(async ({ mood, intensity, note }) => {
    const row = await plantMood({ mood, intensity, note, imagePath: null, isPublic: false })
    setEntries(list => [row, ...list])
    setFresh(row.id)
  }, [])

  return (
    <div className="shell">
      <header className="top">
        <h1>Mood Garden</h1>
        <ThemeSwitcher onChange={t => saveTheme(user.id, t)} />
        <button className="link" onClick={signOut}>Sign out</button>
      </header>

      <nav className="tabs" aria-label="Sections">
        <button className={view === 'garden' ? 'on' : ''} aria-current={view === 'garden'} onClick={() => setView('garden')}>My garden</button>
        <button className={view === 'community' ? 'on' : ''} aria-current={view === 'community'} onClick={() => setView('community')}>Community</button>
      </nav>

      {error && <p className="error" role="alert">{error}</p>}

      {view === 'community' ? <Feed /> : (
        <>
          <GardenCanvas entries={entries} selectedId={selected} onSelect={setSelected} fresh={fresh} weatherMood={summary?.dominant} />
          {entries.length > 0 && (
            <div className="garden-actions">
              {confirmClear ? (
                <>
                  <span role="alert">Remove all your plants and start a new garden? This cannot be undone.</span>
                  <button className="btn" onClick={onClearGarden} disabled={clearing}>{clearing ? 'Removing…' : 'Yes, remove garden'}</button>
                  <button className="btn ghost" onClick={() => setConfirmClear(false)} disabled={clearing}>Cancel</button>
                </>
              ) : (
                <button className="btn ghost" onClick={() => setConfirmClear(true)}>Remove garden and start a new one</button>
              )}
            </div>
          )}
          <FaceScan onPlant={onScanFlower} onDone={refresh} />
          <div className="grid">
            <PlantForm onPlant={onPlant} />
            <aside className="panel side">
              {current ? (
                <article>
                  <h2>{moodById[current.mood].plant}, {moodById[current.mood].label.toLowerCase()}</h2>
                  <p className="muted">{new Date(current.planted_at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })} · strength {current.intensity} of 5</p>
                  {current.note && <p>{current.note}</p>}
                  {photo && <img src={photo} alt="Attached to this entry" />}
                  <label className="check">
                    <input type="checkbox" checked={!!current.is_public} onChange={onToggleShare} />
                    <span>Shared with the community</span>
                  </label>
                  <button className="btn ghost" onClick={onRemove}>Remove this plant</button>
                </article>
              ) : (
                <div>
                  <h2>Your garden</h2>
                  <dl className="stats">
                    <div><dt>Plants</dt><dd>{summary?.total ?? 0}</dd></div>
                    <div><dt>Day streak</dt><dd>{summary?.streak ?? 0}</dd></div>
                    <div><dt>Most common lately</dt><dd>{summary?.dominant ? moodById[summary.dominant].plant : 'None yet'}</dd></div>
                  </dl>
                  <p className="muted">Select any plant to read what you wrote that day.</p>
                </div>
              )}
            </aside>
          </div>
        </>
      )}
    </div>
  )
}
