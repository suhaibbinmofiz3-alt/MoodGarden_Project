import { createClient } from '@supabase/supabase-js'

const STORE = 'mood-garden-supabase'

function saved() {
  try { return JSON.parse(localStorage.getItem(STORE) || 'null') } catch { return null }
}

const stored = saved()
const url = import.meta.env.VITE_SUPABASE_URL || stored?.url
const key = import.meta.env.VITE_SUPABASE_ANON_KEY || stored?.key

function build() {
  if (!url || !key) return null
  try { return createClient(url, key) } catch { return null }
}

export const supabase = build()
export const fromEnv = Boolean(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY)

export function saveConnection(newUrl, newKey) {
  localStorage.setItem(STORE, JSON.stringify({ url: newUrl.trim().replace(/\/+$/, ''), key: newKey.trim() }))
}

export function clearConnection() {
  localStorage.removeItem(STORE)
}
