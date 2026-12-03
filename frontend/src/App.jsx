import { useAuth } from './context/AuthContext'
import { supabase } from './lib/supabase'
import AuthPanel from './components/AuthPanel'
import SetupScreen from './components/SetupScreen'
import Garden from './pages/Garden'

export default function App() {
  const { user, loading } = useAuth()
  if (!supabase) return <SetupScreen />
  if (loading) return <p className="boot" role="status">Watering the soil…</p>
  return user ? <Garden /> : <AuthPanel />
}
