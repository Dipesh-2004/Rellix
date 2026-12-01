import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

export default function HeroSearch() {
  const [q, setQ] = useState('')
  const navigate = useNavigate()

  function submit(e) {
    e.preventDefault()
    const term = q.trim()
    if (term) navigate(`/search?q=${encodeURIComponent(term)}`)
  }

  return (
    <form
      role="search"
      onSubmit={submit}
      className="mt-11 flex h-[72px] max-w-[640px] items-center gap-3 rounded-full border border-ink/25 bg-bg/60 pl-7 pr-2.5"
    >
      <label htmlFor="hero-search" className="sr-only">
        Search for movies, cast, directors
      </label>
      <input
        id="hero-search"
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search for movies, cast, directors..."
        className="h-14 min-w-0 flex-1 border-0 bg-transparent text-[19px] text-ink outline-none placeholder:text-muted"
      />
      <button
        type="submit"
        aria-label="Search"
        className="grid h-14 w-14 flex-none cursor-pointer place-items-center rounded-full border-0 bg-accent text-accent-ink"
      >
        <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
      </button>
    </form>
  )
}