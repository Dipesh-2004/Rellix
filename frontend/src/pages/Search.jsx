import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import SiteHeader from '../components/layout/SiteHeader.jsx'
import BookmarkButton from '../components/ui/BookmarkButton.jsx'
import StarRating from '../components/ui/StarRating.jsx'
import { useApi } from '../lib/useApi.js'

function Tab({ to, active, children }) {
  return (
    <Link
      to={to}
      aria-current={active ? 'page' : undefined}
      className={`-mb-px border-b-2 py-3 text-base font-semibold ${
        active ? 'border-accent text-ink' : 'border-transparent text-muted hover:text-accent'
      }`}
    >
      {children}
    </Link>
  )
}

function RowSkeleton() {
  return (
    <li aria-hidden="true" className="flex items-center gap-6 border-t border-line py-5">
      <div className="h-[108px] w-[72px] flex-none animate-pulse rounded-[10px] bg-surface-2" />
      <div className="flex-1">
        <div className="h-5 w-1/2 animate-pulse rounded bg-surface-2" />
        <div className="mt-3 h-4 w-1/4 animate-pulse rounded bg-surface-2" />
      </div>
    </li>
  )
}

function MovieRow({ movie }) {
  return (
    <li className="flex items-center gap-6 border-t border-line py-5">
      <Link
        to={`/movie/${movie.id}`}
        aria-label={movie.title}
        className="block h-[108px] w-[72px] flex-none overflow-hidden rounded-[10px] border border-line bg-surface-2"
      >
        {movie.poster_url && <img src={movie.poster_url} alt="" loading="lazy" className="h-full w-full object-cover" />}
      </Link>
      <div className="min-w-0 flex-1">
        <h3 className="m-0 text-xl font-bold tracking-[-0.01em]">
          <Link to={`/movie/${movie.id}`} className="hover:text-accent">
            {movie.title}
          </Link>{' '}
          {movie.year && <span className="font-normal text-muted">{movie.year}</span>}
        </h3>
        {movie.stars != null && <StarRating value={movie.stars} className="mt-2 text-base" />}
      </div>
      <BookmarkButton movie={movie} label={movie.title} className="flex-none border border-line" />
    </li>
  )
}

function PersonRow({ person }) {
  return (
    <li className="flex items-center gap-6 border-t border-line py-5">
      <Link
        to={`/person/${person.id}`}
        aria-label={person.name}
        className="block h-[72px] w-[72px] flex-none overflow-hidden rounded-full border border-line bg-surface-2"
      >
        {person.profile_url && (
          <img src={person.profile_url} alt="" loading="lazy" className="h-full w-full object-cover" />
        )}
      </Link>
      <div className="min-w-0 flex-1">
        <h3 className="m-0 text-xl font-bold tracking-[-0.01em]">
          <Link to={`/person/${person.id}`} className="hover:text-accent">
            {person.name}
          </Link>
        </h3>
        {person.known_for && <div className="mt-1 text-[15px] text-ink-soft">{person.known_for}</div>}
      </div>
    </li>
  )
}

export default function Search() {
  const [params, setParams] = useSearchParams()
  const q = (params.get('q') ?? '').trim()
  const type = params.get('type') === 'people' ? 'people' : 'movies'

  const [text, setText] = useState(q)
  useEffect(() => setText(q), [q])

  useEffect(() => {
    document.title = q ? `${q} | Search | Reelix` : 'Search | Reelix'
  }, [q])

  const path = q ? `/search?q=${encodeURIComponent(q)}&type=${type}` : null
  const { data, error, loading } = useApi(path)

  function submit(e) {
    e.preventDefault()
    const next = text.trim()
    if (next) setParams({ q: next, type })
  }

  const tabLink = (t) => `/search?q=${encodeURIComponent(q)}&type=${t}`
  const rows = type === 'people' ? data?.people : data?.movies

  return (
    <>
      <SiteHeader />

      <main className="gutter mx-auto max-w-[1100px] pb-20 pt-12 box-content">
        <form
          role="search"
          onSubmit={submit}
          className="flex h-16 max-w-[720px] items-center gap-3 rounded-full border border-ink/25 bg-surface pl-6 pr-2"
        >
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="flex-none">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" />
          </svg>
          <label htmlFor="q" className="sr-only">
            Search for movies, cast, directors
          </label>
          <input
            id="q"
            type="search"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Search for movies, cast, directors..."
            className="h-12 min-w-0 flex-1 border-0 bg-transparent text-[17px] text-ink placeholder:text-muted"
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

        {!q ? (
          <p className="mt-10 text-lg text-ink-soft">Type a film, an actor or a director to start searching.</p>
        ) : (
          <>
            <h1 className="m-0 mt-9 text-[clamp(32px,4vw,44px)] font-extrabold leading-[1.05] tracking-[-0.03em]">
              Results for “{q}”
            </h1>

            <nav aria-label="Result types" className="mt-7 flex gap-8 border-b border-line">
              <Tab to={tabLink('movies')} active={type === 'movies'}>
                Movies
              </Tab>
              <Tab to={tabLink('people')} active={type === 'people'}>
                People
              </Tab>
            </nav>

            <ul className="m-0 mt-8 list-none p-0" aria-busy={loading}>
              {loading && Array.from({ length: 5 }, (_, i) => <RowSkeleton key={i} />)}
              {rows?.map((item) =>
                type === 'people' ? <PersonRow key={item.id} person={item} /> : <MovieRow key={item.id} movie={item} />,
              )}
            </ul>

            {error && (
              <p role="alert" className="mt-6 text-danger">
                Search didn’t work. {error.message}
              </p>
            )}
            {!loading && !error && rows?.length === 0 && (
              <p className="mt-6 text-lg text-ink-soft">
                Nothing found for “{q}”. Check the spelling or try another search.
              </p>
            )}
          </>
        )}
      </main>

      <footer className="gutter flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-line py-6 text-[13px] text-muted">
        <span>This product uses the TMDB API but is not endorsed or certified by TMDB.</span>
        <span className="flex gap-5">
          <Link to="/privacy" className="hover:text-accent">Privacy</Link>
          <Link to="/terms" className="hover:text-accent">Terms</Link>
          <Link to="/contact" className="hover:text-accent">Contact</Link>
        </span>
      </footer>
    </>
  )
}