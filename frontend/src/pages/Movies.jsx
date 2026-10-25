import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import SiteHeader from '../components/layout/SiteHeader.jsx'
import MovieCard from '../components/movie/MovieCard.jsx'
import { api } from '../lib/api.js'
import { useApi } from '../lib/useApi.js'

const SORTS = [
  { value: 'popular', label: 'Popular' },
  { value: 'top', label: 'Top rated' },
  { value: 'new', label: 'Newest' },
]

// The code is the two-letter language code TMDB uses.
const LANGUAGES = [
  { value: 'hi', label: 'Hindi' },
  { value: 'en', label: 'English' },
  { value: 'te', label: 'Telugu' },
  { value: 'ta', label: 'Tamil' },
  { value: 'ml', label: 'Malayalam' },
  { value: 'kn', label: 'Kannada' },
  { value: 'bn', label: 'Bengali' },
  { value: 'mr', label: 'Marathi' },
  { value: 'pa', label: 'Punjabi' },
  { value: 'gu', label: 'Gujarati' },
  { value: 'ko', label: 'Korean' },
  { value: 'ja', label: 'Japanese' },
]

const chip = (active) =>
  `h-10 cursor-pointer rounded-full border px-4 text-sm font-semibold ${
    active ? 'border-accent bg-accent text-accent-ink' : 'border-line-strong bg-transparent text-ink-soft hover:text-accent'
  }`

const emptyState = { movies: [], page: 0, totalPages: 1, loading: true, error: null }

export default function Movies() {
  const [params, setParams] = useSearchParams()

  // The filters live in the address, like /movies?genre=878&sort=top&language=hi, so links and Back work.
  const genreParam = Number(params.get('genre'))
  const genre = Number.isInteger(genreParam) && genreParam > 0 ? genreParam : null
  const sort = SORTS.some((s) => s.value === params.get('sort')) ? params.get('sort') : 'popular'
  const language = LANGUAGES.some((l) => l.value === params.get('language')) ? params.get('language') : null

  const { data: genres } = useApi('/movies/genres')
  const [state, setState] = useState(emptyState)
  const latest = useRef(0)

  const load = useCallback(
    async (page) => {
      const id = ++latest.current // so an old, slow answer can't overwrite a newer one
      setState((s) => ({ ...s, loading: true, error: null }))
      try {
        const qs = new URLSearchParams({ sort, page: String(page) })
        if (genre) qs.set('genre', String(genre))
        if (language) qs.set('language', language)
        const data = await api(`/movies/browse?${qs}`)
        if (id !== latest.current) return
        setState((s) => {
          const seen = new Map((page === 1 ? [] : s.movies).map((m) => [m.id, m]))
          data.movies.forEach((m) => seen.set(m.id, m)) // TMDB sometimes repeats a film between pages
          return { movies: [...seen.values()], page: data.page, totalPages: data.total_pages, loading: false, error: null }
        })
      } catch (error) {
        if (id !== latest.current) return
        setState((s) => ({ ...s, loading: false, error }))
      }
    },
    [genre, sort, language],
  )

  // Whenever the filters change, start again from page 1.
  useEffect(() => {
    setState(emptyState)
    load(1)
  }, [load])

  useEffect(() => {
    document.title = 'Movies | Reelix'
  }, [])

  function setFilter(changes) {
    const next = new URLSearchParams(params)
    for (const [key, value] of Object.entries(changes)) {
      if (value == null || value === 'popular') next.delete(key)
      else next.set(key, String(value))
    }
    setParams(next)
  }

  const { movies, page, totalPages, loading, error } = state
  const firstLoad = loading && movies.length === 0
  const canLoadMore = page > 0 && page < totalPages

  return (
    <>
      <SiteHeader />

      <main className="gutter mx-auto max-w-[1280px] pb-20 pt-12 box-content">
        <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-accent">Movies</div>
        <h1 className="m-0 mt-2.5 text-[clamp(36px,5vw,56px)] font-extrabold leading-[1.02] tracking-[-0.03em]">
          Find your next film.
        </h1>

        <section aria-label="Filters" className="mt-8 flex flex-col gap-5">
          <div role="group" aria-label="Sort by" className="flex flex-wrap gap-2">
            {SORTS.map((s) => (
              <button
                key={s.value}
                type="button"
                aria-pressed={sort === s.value}
                onClick={() => setFilter({ sort: s.value })}
                className={chip(sort === s.value)}
              >
                {s.label}
              </button>
            ))}
          </div>

          <div role="group" aria-label="Language" className="flex flex-wrap gap-2">
            <button type="button" aria-pressed={language === null} onClick={() => setFilter({ language: null })} className={chip(language === null)}>
              All languages
            </button>
            {LANGUAGES.map((l) => (
              <button
                key={l.value}
                type="button"
                aria-pressed={language === l.value}
                onClick={() => setFilter({ language: l.value })}
                className={chip(language === l.value)}
              >
                {l.label}
              </button>
            ))}
          </div>

          <div role="group" aria-label="Genre" className="flex flex-wrap gap-2">
            <button type="button" aria-pressed={genre === null} onClick={() => setFilter({ genre: null })} className={chip(genre === null)}>
              All genres
            </button>
            {genres?.map((g) => (
              <button
                key={g.id}
                type="button"
                aria-pressed={genre === g.id}
                onClick={() => setFilter({ genre: g.id })}
                className={chip(genre === g.id)}
              >
                {g.name}
              </button>
            ))}
          </div>
        </section>

        <ul
          className="m-0 mt-10 grid list-none grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-x-6 gap-y-10 p-0"
          aria-busy={loading}
        >
          {firstLoad &&
            Array.from({ length: 12 }, (_, i) => (
              <li key={i} aria-hidden="true">
                <div className="aspect-[2/3] animate-pulse rounded-2xl border border-line bg-surface-2" />
                <div className="mt-3.5 h-4 w-3/4 animate-pulse rounded bg-surface-2" />
                <div className="mt-2 h-3 w-1/3 animate-pulse rounded bg-surface-2" />
              </li>
            ))}
          {movies.map((movie) => (
            <li key={movie.id}>
              <MovieCard movie={movie} className="w-full" />
            </li>
          ))}
        </ul>

        {error && (
          <div role="alert" className="mt-8">
            <p className="text-danger">Couldn’t load films. {error.message}</p>
            <button
              type="button"
              onClick={() => load(page + 1)}
              className="mt-3 h-12 cursor-pointer rounded-full border border-line-strong bg-transparent px-6 font-semibold text-ink"
            >
              Try again
            </button>
          </div>
        )}

        {!loading && !error && movies.length === 0 && (
          <p className="mt-10 text-lg text-ink-soft">No films match these filters.</p>
        )}

        {canLoadMore && !error && (
          <div className="mt-12 flex justify-center">
            <button
              type="button"
              onClick={() => load(page + 1)}
              disabled={loading}
              className="h-14 cursor-pointer rounded-full border border-ink/30 bg-transparent px-10 text-base font-semibold text-ink hover:text-accent disabled:opacity-60"
            >
              {loading ? 'Loading…' : 'Load more films'}
            </button>
          </div>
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