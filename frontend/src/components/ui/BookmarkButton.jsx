import { useState } from 'react'

// Bookmark toggle with two states: outline and saved (lime).
// onChange is called with the new saved value. We connect it to the API later.
export default function BookmarkButton({ label, initialSaved = false, onChange, className = '' }) {
  const [saved, setSaved] = useState(initialSaved)

  function toggle() {
    const next = !saved
    setSaved(next)
    onChange?.(next)
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={saved}
      aria-label={saved ? `Remove ${label} from watchlist` : `Add ${label} to watchlist`}
      className={`grid h-11 w-11 cursor-pointer place-items-center rounded-xl border-0 bg-bg/50 ${
        saved ? 'text-accent' : 'text-ink'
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