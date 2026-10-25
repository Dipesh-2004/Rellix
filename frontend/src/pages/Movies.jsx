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
  { value: 'upcoming', label: 'Upcoming' },
]

// The code is the two-letter language code TMDB uses.
const LANGUAGES = [
  { value: 'hi', label: 'Hindi' },
  { value: 'en', label: 'English' },
  { value: 'ne', label: 'Nepali' },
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
  { value: 'zh', label: 'Chinese' },
  { value: 'es', label: 'Spanish' },
  { value: 'fr', label: 'French' },
]

const emptyState = { movies: [], page: 0, totalPages: 1, loading: true, error: null }

// A button that opens a small list to pick one option from. It closes on outside click or Esc.
function FilterMenu({ label, options, value, onChange, columns = 1 }) {
  const [open, setOpen] = useState(false)
  const box = useRef(null)
  const selected = options.find((o) => String(o.value) === String(value))

  useEffect(() => {
    if (!open) return
    const onDown = (e) => box.current && !box.current.contains(e.target) && setOpen(false)
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  function pick(next) {
    onChange(next)
    setOpen(false)
  }

  const item = (active) =>
    `flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border-0 px-3.5 py-2.5 text-left text-[15px] ${
      active ? 'bg-surface-2 font-semibold text-accent' : 'bg-transparent text-ink hover:bg-surface-2'
    }`

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={`inline-flex h-11 cursor-pointer items-center gap-2.5 rounded-full border bg-transparent px-5 text-sm font-semibold ${
          selected ? 'border-accent text-accent' : 'border-line-strong text-ink hover:border-ink/50'
        }`}
      >
        {selected ? selected.label : label}
        <svg
          aria-hidden="true"
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={`transition-transform ${open ? 'rotate-180' : ''}`}
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={label}
          className={`absolute left-0 top-full z-30 mt-2 max-h-[360px] overflow-y-auto rounded-2xl border border-line-strong bg-surface p-2 shadow-[0_24px_60px_rgba(0,0,0,0.55)] ${
            columns === 2 ? 'w-[min(360px,90vw)]' : 'w-[min(240px,90vw)]'
          }`}
        >
          <div className={columns === 2 ? 'grid grid-cols-2 gap-x-1' : ''}>
            <button
              type="button"
              role="option"
              aria-selected={!selected}
              onClick={() => pick(null)}
              className={`${item(!selected)} ${columns === 2 ? 'col-span-2' : ''}`}
            >
              All
              {!selected && <span aria-hidden="true">✓</span>}
            </button>
            {options.map((o) => {
              const active = String(o.value) === String(value)
              return (
                <button
                  key={o.value}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => pick(o.value)}
                  className={item(active)}
                >
                  {o.label}
                  {active && <span aria-hidden="true">✓</span>}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

// A small tag showing a filter that is on, with an ✕ to turn it off.
function ActiveChip({ children, onRemove }) {
  return (
    <button
      type="button"
      onClick={onRemove}
      aria-label={`Remove filter ${children}`}
      className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-full border border-line-strong bg-surface-2 px-3.5 text-sm font-semibold text-ink hover:border-accent hover:text-accent"
    >
      {children}
      <span aria-hidden="true" className="text-muted">
        ✕
      </span>
    </button>
  )
}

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

  const genreOptions = (genres ?? []).map((g) => ({ value: g.id, label: g.name }))
  const languageLabel = LANGUAGES.find((l) => l.value === language)?.label
  const genreLabel = genreOptions.find((g) => g.value === genre)?.label

  return (
    <>
      <SiteHeader />

      <main className="gutter mx-auto max-w-[1280px] pb-20 pt-12 box-content">
        <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-accent">Movies</div>
        <h1 className="m-0 mt-2.5 text-[clamp(36px,5vw,56px)] font-extrabold leading-[1.02] tracking-[-0.03em]">
          Find your next film.
        </h1>

        <section aria-label="Filters" className="mt-8">
          <div className="flex flex-wrap items-center gap-3">
            <div role="group" aria-label="Sort by" className="inline-flex rounded-full border border-line-strong p-1">
              {SORTS.map((s) => (
                <button
                  key={s.value}
                  type="button"
                  aria-pressed={sort === s.value}
                  onClick={() => setFilter({ sort: s.value })}
                  className={`h-9 cursor-pointer rounded-full border-0 px-4 text-sm font-semibold ${
                    sort === s.value ? 'bg-accent text-accent-ink' : 'bg-transparent text-ink-soft hover:text-ink'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            <FilterMenu
              label="Language"
              options={LANGUAGES}
              value={language}
              onChange={(v) => setFilter({ language: v })}
            />
            <FilterMenu
              label="Genre"
              options={genreOptions}
              value={genre}
              onChange={(v) => setFilter({ genre: v })}
              columns={2}
            />
          </div>

          {(language || genre) && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {language && <ActiveChip onRemove={() => setFilter({ language: null })}>{languageLabel}</ActiveChip>}
              {genre && genreLabel && <ActiveChip onRemove={() => setFilter({ genre: null })}>{genreLabel}</ActiveChip>}
              <button
                type="button"
                onClick={() => setFilter({ language: null, genre: null })}
                className="h-9 cursor-pointer border-0 bg-transparent px-2 text-sm font-semibold text-muted hover:text-accent"
              >
                Clear all
              </button>
            </div>
          )}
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