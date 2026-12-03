import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import Plant from './Plant'
import { fromEnv, clearConnection } from '../lib/supabase'

const COPY = {
  signin: { title: 'Welcome back', cta: 'Sign in' },
  signup: { title: 'Start your garden', cta: 'Create account' },
  magic:  { title: 'Sign in by email link', cta: 'Send link' },
}

export default function AuthPanel() {
  const auth = useAuth()
  const [mode, setMode] = useState('signin')
  const [f, setF] = useState({ name: '', email: '', password: '' })
  const [msg, setMsg] = useState(null)
  const [busy, setBusy] = useState(false)
  const set = k => e => setF({ ...f, [k]: e.target.value })

  async function submit(e) {
    e.preventDefault(); setBusy(true); setMsg(null)
    const res = mode === 'signup' ? await auth.signUp(f.email, f.password, f.name)
              : mode === 'magic'  ? await auth.magicLink(f.email)
              : await auth.signIn(f.email, f.password)
    setBusy(false)
    if (res.error) return setMsg({ bad: true, text: res.error.message })
    if (mode !== 'signin') setMsg({ text: 'Check your inbox to confirm and continue.' })
  }

  async function google() {
    setMsg(null)
    const { error } = await auth.google()
    if (error) setMsg({ bad: true, text: error.message })
  }

  function changeConnection() {
    clearConnection()
    window.location.reload()
  }

  return (
    <main className="auth">
      <div className="auth-art" aria-hidden="true">
        {['joy', 'love', 'calm', 'sad', 'tired'].map((m, i) => <Plant key={m} mood={m} intensity={i % 2 ? 5 : 3} animate />)}
      </div>
      <form className="panel auth-card" onSubmit={submit}>
        <h1>Mood Garden</h1>
        <h2>{COPY[mode].title}</h2>
        {mode === 'signup' && (
          <label className="field"><span>Your name</span><input required value={f.name} onChange={set('name')} autoComplete="name" /></label>
        )}
        <label className="field"><span>Email</span><input type="email" required value={f.email} onChange={set('email')} autoComplete="email" /></label>
        {mode !== 'magic' && (
          <label className="field"><span>Password</span>
            <input type="password" required minLength="8" value={f.password} onChange={set('password')}
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} />
          </label>
        )}
        {msg && <p className={msg.bad ? 'error' : 'ok'} role="alert">{msg.text}</p>}
        <button className="btn" disabled={busy}>{busy ? 'One moment…' : COPY[mode].cta}</button>
        <button type="button" className="btn ghost" onClick={google}>Continue with Google</button>
        <p className="switch">
          {mode !== 'signin' && <button type="button" onClick={() => setMode('signin')}>I have an account</button>}
          {mode !== 'signup' && <button type="button" onClick={() => setMode('signup')}>Create an account</button>}
          {mode !== 'magic'  && <button type="button" onClick={() => setMode('magic')}>Email me a link</button>}
        </p>
        {!fromEnv && (
          <p className="switch">
            <button type="button" onClick={changeConnection}>Change Supabase connection</button>
          </p>
        )}
      </form>
    </main>
  )
}
