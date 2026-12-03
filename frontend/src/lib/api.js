import { supabase } from './supabase'

async function compress(file, max = 1280) {
  const bmp = await createImageBitmap(file)
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height))
  const c = document.createElement('canvas')
  c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale)
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height)
  return new Promise(res => c.toBlob(res, 'image/webp', 0.82))
}

export async function uploadPhoto(userId, file) {
  const blob = await compress(file)
  const path = `${userId}/${crypto.randomUUID()}.webp`
  const { error } = await supabase.storage.from('garden-photos').upload(path, blob, { contentType: 'image/webp' })
  if (error) throw error
  return path
}

export async function photoUrl(path) {
  if (!path) return path
  const { data } = await supabase.storage.from('garden-photos').createSignedUrl(path, 3600)
  return data?.signedUrl
}

export async function listEntries() {
  const { data, error } = await supabase.from('entries').select('*').order('planted_at', { ascending: false }).limit(200)
  if (error) throw error
  return data
}

export async function plantMood({ mood, intensity, note, imagePath, isPublic = false }) {
  const { data, error } = await supabase.rpc('plant_mood', { p_mood: mood, p_intensity: intensity, p_note: note, p_image_path: imagePath, p_public: isPublic })
  if (error) throw error
  return data
}

export async function removeEntry(entry) {
  if (entry.image_path) await supabase.storage.from('garden-photos').remove([entry.image_path])
  const { error } = await supabase.from('entries').delete().eq('id', entry.id)
  if (error) throw error
}

export async function clearGarden() {
  const { data: auth } = await supabase.auth.getUser()
  const uid = auth.user.id
  const { data: rows, error: readError } = await supabase.from('entries').select('image_path').eq('user_id', uid).not('image_path', 'is', null)
  if (readError) throw readError
  const paths = rows.map(r => r.image_path)
  for (let i = 0; i < paths.length; i += 100) {
    const { error } = await supabase.storage.from('garden-photos').remove(paths.slice(i, i + 100))
    if (error) throw error
  }
  const { error } = await supabase.from('entries').delete().eq('user_id', uid)
  if (error) throw error
}

export async function gardenSummary(entries) {
  const { data, error } = await supabase.rpc('garden_summary')
  if (error) throw error
  return data
}

export async function saveTheme(userId, theme) {
  await supabase.from('profiles').update({ theme }).eq('id', userId)
}

export async function setPublic(entry, value) {
  const { error } = await supabase.from('entries').update({ is_public: value }).eq('id', entry.id)
  if (error) throw error
}

export async function listFeed() {
  const { data, error } = await supabase.rpc('public_feed', { p_limit: 60 })
  if (error) throw error
  return data
}

export async function reportEntry(id, reason) {
  const { error } = await supabase.rpc('report_entry', { p_entry: id, p_reason: reason })
  if (error) throw error
}
