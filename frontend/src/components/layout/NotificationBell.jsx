import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext.jsx'

function timeAgo(iso) {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000)
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)}m ago`
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`
  return `${Math.floor(s / 86400)}d ago`
}

export default function NotificationBell() {
  const { user, authApi } = useAuth()
  const [data, setData] = useState({ unread: 0, items: [] })
  const [open, setOpen] = useState(false)
  const box = useRef(null)

  const load = useCallback(async () => {
    try {
      setData(await authApi('/notifications'))
    } catch {
      /* the bell just stays as it was */
    }
  }, [authApi])

  // Load when you sign in, then check again every minute.
  useEffect(() => {
    if (!user) {
      setData({ unread: 0, items: [] })
      return
    }
    load()
    const timer = setInterval(load, 60000)
    return () => clearInterval(timer)
  }, [user, load])

  // Close on a click outside, or Esc.
  useEffect(() => {
    if (!open) return
    const away = (e) => box.current && !box.current.contains(e.target) && setOpen(false)
    const esc = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', away)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('mousedown', away)
      document.removeEventListener('keydown', esc)
    }
  }, [open])

  async function markAll() {
    setData((d) => ({ unread: 0, items: d.items.map((n) => ({ ...n, read: true })) }))
    try {
      await authApi('/notifications/read-all', { method: 'POST' })
    } catch {
      load()
    }
  }

  if (!user) return null

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen((o) => !o)
          if (!open) load()
        }}
        aria-label={data.unread ? `Notifications, ${data.unread} new` : 'Notifications'}
        aria-expanded={open}
        className="relative grid h-11 w-11 cursor-pointer place-items-center rounded-full border border-line bg-transparent text-ink hover:text-accent"
      >
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 9a6 6 0 1 1 12 0c0 6 2 7 2 7H4s2-1 2-7z" />
          <path d="M10 20a2 2 0 0 0 4 0" />
        </svg>
        {data.unread > 0 && (
          <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1 text-[11px] font-bold text-accent-ink">
            {data.unread > 9 ? '9+' : data.unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-[calc(100%+10px)] z-50 w-[min(360px,92vw)] overflow-hidden rounded-2xl border border-line-strong bg-surface shadow-[0_24px_60px_rgba(0,0,0,0.6)]">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <div className="text-[15px] font-bold">Notifications</div>
            {data.unread > 0 && (
              <button type="button" onClick={markAll} className="cursor-pointer border-0 bg-transparent text-[13px] font-semibold text-accent">
                Mark all as read
              </button>
            )}
          </div>
          {data.items.length === 0 ? (
            <p className="m-0 px-4 py-8 text-center text-sm text-ink-soft">
              Nothing yet. You’ll hear here when a film you’re waiting for is out, or when someone follows you or likes your review.
            </p>
          ) : (
            <ul className="m-0 max-h-[420px] list-none overflow-y-auto p-0">
              {data.items.map((n) => (
                <li key={n.id}>
                  <Link
                    to={n.link}
                    onClick={() => setOpen(false)}
                    className={`flex items-start gap-3 border-b border-line px-4 py-3 last:border-b-0 hover:bg-surface-2 ${n.read ? '' : 'bg-accent/5'}`}
                  >
                    <span aria-hidden="true" className={`mt-1.5 h-2 w-2 flex-none rounded-full ${n.read ? 'bg-transparent' : 'bg-accent'}`} />
                    <span className="min-w-0">
                      <span className="block text-[14px] leading-snug text-ink">{n.message}</span>
                      <span className="mt-0.5 block text-xs text-muted">{timeAgo(n.created_at)}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}