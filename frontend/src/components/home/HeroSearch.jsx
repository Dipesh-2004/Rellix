import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

const trendingSearches = ['Inception', 'Studio Ghibli', 'A24', 'Christopher Nolan', 'Dark Comedies']

export default function HeroSearch() {
  const [q, setQ] = useState('')
  const navigate = useNavigate()

  function submit(e) {
    e.preventDefault()
    const term = q.trim()
    if (term) navigate(`/search?q=${encodeURIComponent(term)}`)
  }

  return (
    <div>
      <form
        role="search"
        onSubmit={submit}
        className="mt-10 flex h-16 max-w-[560px] items-center gap-3 rounded-full border border-ink/25 bg-bg/60 pl-6 pr-2"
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
          className="h-12 min-w-0 flex-1 border-0 bg-transparent text-[17px] text-ink outline-none placeholder:text-muted"
        />
        <button
          type="submit"
          aria-label="Search"
          className="grid h-12 w-12 flex-none cursor-pointer place-items-center rounded-full border-0 bg-accent text-accent-ink"
        >
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </button>
      </form>

      <div className="mt-5 flex flex-wrap items-center gap-x-[22px] gap-y-2 text-sm">
        <span className="text-muted">Trending searches:</span>
        {trendingSearches.map((t, i) => (
          <Link
            key={t}
            to={`/search?q=${encodeURIComponent(t)}`}
            className={i === 0 ? 'font-medium text-accent' : 'hover:text-accent'}
          >
            {t}
          </Link>
        ))}
      </div>
    </div>
  )
}