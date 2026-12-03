import { useCallback, useEffect, useState } from 'react'
import Plant from './Plant'
import { listFeed, reportEntry, photoUrl } from '../lib/api'
import { moodById } from '../lib/moods'

function Post({ post, onReport }) {
  const [img, setImg] = useState(null)
  useEffect(() => {
    setImg(null)
    if (post.image_path) photoUrl(post.image_path).then(setImg)
  }, [post.image_path])
  const m = moodById[post.mood]
  return (
    <article className="post">
      <div className="post-plant"><Plant mood={post.mood} intensity={post.intensity} /></div>
      <div className="post-body">
        <h3>{post.author}{post.mine && <span className="tag">You</span>}</h3>
        <p className="muted">
          {m.plant}, {m.label.toLowerCase()} · {new Date(post.planted_at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
        </p>
        {post.note && <p>{post.note}</p>}
        {img && <img src={img} alt="Shared with this plant" loading="lazy" />}
        {!post.mine && <button className="link" onClick={() => onReport(post)}>Report</button>}
      </div>
    </article>
  )
}

export default function Feed() {
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    try {
      setPosts(await listFeed()); setError('')
    } catch (e) {
      setError('Could not load the community feed. Make sure supabase/migrations/002_community.sql has been run.')
    } finally { setLoading(false) }
  }, [])

  useEffect(() => {
    load()
    const t = setInterval(load, 20000)
    return () => clearInterval(t)
  }, [load])

  async function onReport(post) {
    if (!window.confirm('Report this post as inappropriate? You will not see it again.')) return
    try {
      await reportEntry(post.id, 'user report')
      setPosts(p => p.filter(x => x.id !== post.id))
    } catch (e) { setError('Could not send the report. Try again.') }
  }

  return (
    <section aria-label="Community feed">
      <div className="feed-head">
        <h2>Community garden</h2>
        <button className="btn ghost" onClick={load}>Refresh</button>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {loading && <p className="muted" role="status">Loading…</p>}
      {!loading && !error && posts.length === 0 && <p className="panel">Nobody has shared a plant yet. Tick "Share with the community" when you plant one.</p>}
      <div className="posts">{posts.map(p => <Post key={p.id} post={p} onReport={onReport} />)}</div>
    </section>
  )
}
