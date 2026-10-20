import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext.jsx'
import { useWatchlist } from '../../watchlist/WatchlistContext.jsx'

// Pass movie={{ id, title, year, poster_url }} to save to the real watchlist.
// Without movie (the sample cards on the page) it only switches on and off for show.
export default function BookmarkButton({ movie, label, initialSaved = false, className = '' }) {
  const { user } = useAuth()
  const watchlist = useWatchlist()
  const navigate = useNavigate()
  const [demoSaved, setDemoSaved] = useState(initialSaved)
  const [busy, setBusy] = useState(false)

  const real = Boolean(movie)
  const saved = real ? watchlist.has(movie.id) : demoSaved

  async function onClick() {
    if (!real) {
      setDemoSaved((s) => !s)
      return
    }
    if (!user) {
      navigate('/signin')
      return
    }
    if (busy) return
    setBusy(true)
    try {
      await watchlist.toggle(movie)
    } catch {
      // The button already went back to how it was.
    } finally {
      setBusy(false)
    }
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={saved}
      aria-label={`${saved ? 'Remove' : 'Add'} ${label} ${saved ? 'from' : 'to'} watchlist`}
      className={`grid h-11 w-11 cursor-pointer place-items-center rounded-full border-0 backdrop-blur ${
        saved ? 'bg-accent text-accent-ink' : 'bg-bg/65 text-ink hover:text-accent'
      } ${className}`}
    >
      <svg
        aria-hidden="true"
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill={saved ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      >
        <path d="M6 3h12v18l-6-4-6 4z" />
      </svg>
    </button>
  )
}