import { useState } from 'react'
import { saveConnection } from '../lib/supabase'

export default function SetupScreen() {
  const [url, setUrl] = useState('')
  const [key, setKey] = useState('')
  const [error, setError] = useState('')

  function submit(e) {
    e.preventDefault()
    if (!/^https:\/\/[^\s/]+\.[^\s/]+/.test(url.trim())) {
      setError('The project URL must start with https:// and look like https://xxxx.supabase.co')
      return
    }
    if (key.trim().length < 20) {
      setError('That key looks too short. Copy the whole publishable key.')
      return
    }
    saveConnection(url, key)
    window.location.reload()
  }

  return (
    <main className="auth">
      <form className="panel auth-card" onSubmit={submit}>
        <h1>Mood Garden</h1>
        <h2>Connect your Supabase project</h2>
        <p className="muted">
          Sign-in needs a Supabase project. In Supabase, open your project, click Connect (or Project Settings, API Keys) and copy the two values below.
          You only do this once on this browser. You can also put them in <code>frontend/.env</code>.
        </p>
        <label className="field">
          <span>Project URL</span>
          <input type="url" required value={url} onChange={e => setUrl(e.target.value)} placeholder="https://xxxx.supabase.co" autoComplete="off" />
        </label>
        <label className="field">
          <span>Publishable key</span>
          <input type="text" required value={key} onChange={e => setKey(e.target.value)} placeholder="sb_publishable_..." autoComplete="off" spellCheck="false" />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn">Connect and continue</button>
        <p className="muted">Never paste the secret key or the service_role key here.</p>
      </form>
    </main>
  )
}
