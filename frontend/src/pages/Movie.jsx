import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import SiteHeader from '../components/layout/SiteHeader.jsx'
import StarRating from '../components/ui/StarRating.jsx'
import LogFilmDialog from '../components/diary/LogFilmDialog.jsx'
import { useAuth } from '../auth/AuthContext.jsx'
import { useWatchlist } from '../watchlist/WatchlistContext.jsx'
import { useApi } from '../lib/useApi.js'

function initials(name) {
  return name
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
}

function SectionHeading({ label, children, id }) {
  return (
    <>
      <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-accent">{label}</div>
      <h2 id={id} className="m-0 mt-2.5 text-[36px] font-extrabold leading-[1.05] tracking-[-0.025em]">
        {children}
      </h2>
    </>
  )
}

function CastCard({ person }) {
  return (
    <li className="w-[120px] flex-none">
      <div className="grid h-24 w-24 place-items-center overflow-hidden rounded-full border border-line bg-surface-2 text-[28px] font-extrabold text-muted">
        {person.profile_url ? (
          <img src={person.profile_url} alt="" loading="lazy" className="h-full w-full object-cover" />
        ) : (
          initials(person.name)
        )}
      </div>
      <div className="mt-3 text-[15px] font-semibold leading-tight">{person.name}</div>
      {person.character && <div className="mt-0.5 text-[13px] text-muted">{person.character}</div>}
    </li>
  )
}

function PageSkeleton() {
  return (
    <div className="gutter flex flex-wrap gap-12 py-10" aria-hidden="true">
      <div className="aspect-[2/3] w-[300px] max-w-full animate-pulse rounded-[18px] bg-surface-2" />
      <div className="min-w-0 flex-1 basis-[440px]">
        <div className="h-4 w-1/3 animate-pulse rounded bg-surface-2" />
        <div className="mt-4 h-16 w-3/4 animate-pulse rounded bg-surface-2" />
        <div className="mt-6 h-24 max-w-[560px] animate-pulse rounded bg-surface-2" />
      </div>
    </div>
  )
}

export default function Movie() {
  const { id } = useParams()
  const { data: movie, error, loading } = useApi(`/movies/${id}`)
  const { user } = useAuth()
  const watchlist = useWatchlist()
  const navigate = useNavigate()

  const [logOpen, setLogOpen] = useState(false)
  const [justLogged, setJustLogged] = useState(false)
  const [watchlistBusy, setWatchlistBusy] = useState(false)
  const [watchlistError, setWatchlistError] = useState('')

  useEffect(() => {
    document.title = movie ? `${movie.title} | Reelix` : 'Reelix'
  }, [movie])

  // Moving to another film clears the messages from the previous one.
  useEffect(() => {
    setJustLogged(false)
    setWatchlistError('')
  }, [id])

  const onWatchlist = movie ? watchlist.has(movie.id) : false

  function openLog() {
    if (!user) {
      navigate('/signin')
      return
    }
    setLogOpen(true)
  }

  async function toggleWatchlist() {
    if (!user) {
      navigate('/signin')
      return
    }
    if (watchlistBusy) return
    setWatchlistBusy(true)
    setWatchlistError('')
    try {
      await watchlist.toggle(movie)
    } catch (err) {
      setWatchlistError(err.status === 401 ? 'Your session ended. Please sign in again.' : err.message)
    } finally {
      setWatchlistBusy(false)
    }
  }

  return (
    <>
      {/* Dimmed backdrop behind the top of the page */}
      <div className="relative overflow-hidden">
        {movie?.backdrop_url && (
          <img
            src={movie.backdrop_url}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 h-full w-full object-cover opacity-40"
          />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[linear-gradient(90deg,#0B0A09_0%,rgba(11,10,9,0.85)_30%,rgba(11,10,9,0.3)_75%),linear-gradient(0deg,#0B0A09_0%,rgba(11,10,9,0)_35%)]"
        />

        <div className="relative z-10">
          <SiteHeader />

          {loading && <PageSkeleton />}

          {error && (
            <div className="gutter py-20" role="alert">
              <h1 className="m-0 text-4xl font-extrabold tracking-[-0.03em]">We couldn’t find that film.</h1>
              <p className="mt-3 text-ink-soft">{error.message}</p>
              <Link to="/" className="mt-6 inline-flex h-12 items-center rounded-full bg-accent px-7 font-bold text-accent-ink">
                Back to home
              </Link>
            </div>
          )}

          {movie && (
            <div className="gutter flex flex-wrap items-start gap-12 pb-[72px] pt-10">
              <div className="aspect-[2/3] w-[300px] max-w-full flex-none overflow-hidden rounded-[18px] border border-line-strong bg-surface-2 shadow-[0_24px_60px_rgba(0,0,0,0.5)]">
                {movie.poster_url && (
                  <img src={movie.poster_url} alt={`${movie.title} poster`} className="h-full w-full object-cover" />
                )}
              </div>

              <div className="min-w-0 max-w-[640px] flex-1 basis-[440px]">
                <div className="text-sm text-ink-soft">
                  {[movie.year, movie.runtime_min && `${movie.runtime_min} min`].filter(Boolean).join(' · ')}
                  {movie.director && (
                    <>
                      {' · Directed by '}
                      <span className="font-semibold text-ink">{movie.director}</span>
                    </>
                  )}
                </div>
                <h1 className="m-0 mt-3 text-[clamp(44px,6vw,76px)] font-extrabold leading-[0.95] tracking-[-0.035em]">
                  {movie.title}
                </h1>
                {movie.tagline && <div className="mt-3.5 text-base italic text-ink-soft">{movie.tagline}</div>}

                {movie.genres?.length > 0 && (
                  <ul className="m-0 mt-5 flex list-none flex-wrap gap-2 p-0">
                    {movie.genres.map((g) => (
                      <li key={g} className="inline-flex h-8 items-center rounded-full border border-ink/30 px-3.5 text-[13px] font-medium">
                        {g}
                      </li>
                    ))}
                  </ul>
                )}

                {movie.overview && (
                  <p className="m-0 mt-6 max-w-[560px] text-[17px] leading-[1.6] text-ink-soft">{movie.overview}</p>
                )}

                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={openLog}
                    className="h-[52px] cursor-pointer rounded-full border-0 bg-accent px-8 text-base font-bold text-accent-ink"
                  >
                    Log this film
                  </button>
                  <button
                    type="button"
                    onClick={toggleWatchlist}
                    aria-pressed={onWatchlist}
                    className={`inline-flex h-[52px] cursor-pointer items-center gap-2.5 rounded-full border bg-bg/40 px-7 text-base font-semibold ${
                      onWatchlist ? 'border-accent text-accent' : 'border-ink/35 text-ink'
                    }`}
                  >
                    <svg
                      aria-hidden="true"
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill={onWatchlist ? 'currentColor' : 'none'}
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinejoin="round"
                    >
                      <path d="M6 3h12v18l-6-4-6 4z" />
                    </svg>
                    {onWatchlist ? 'On your watchlist' : 'Watchlist'}
                  </button>
                </div>

                {justLogged && (
                  <p role="status" className="mt-4 text-[15px] text-accent">
                    Added to your diary. <Link to="/diary" className="font-semibold underline">View diary</Link>
                  </p>
                )}
                {watchlistError && (
                  <p role="alert" className="mt-4 text-[15px] text-danger">
                    {watchlistError}
                  </p>
                )}
              </div>

              <aside aria-label="Ratings" className="min-w-0 max-w-[360px] flex-1 basis-[300px] rounded-[20px] border border-line bg-surface/90 p-6">
                <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-accent">Ratings</div>
                {movie.stars != null ? (
                  <>
                    <div className="mt-3 flex items-baseline gap-3">
                      <span className="text-5xl font-extrabold leading-none tracking-[-0.03em]">{movie.stars.toFixed(1)}</span>
                      <span className="text-sm text-muted">out of 5 on TMDB</span>
                    </div>
                    <StarRating value={movie.stars} className="mt-3 text-xl" />
                  </>
                ) : (
                  <p className="mt-3 text-sm text-muted">No ratings yet.</p>
                )}
                <div className="mt-5 border-t border-line pt-4 text-sm text-ink-soft">Your rating</div>
                <div role="img" aria-label="Not rated yet" className="mt-1.5 text-[26px] tracking-[4px] text-line">
                  ★★★★★
                </div>
              </aside>
            </div>
          )}
        </div>
      </div>

      {movie && (
        <main className="gutter pb-20">
          {movie.cast?.length > 0 && (
            <section aria-labelledby="cast-h">
              <SectionHeading label="Cast" id="cast-h">
                Cast and crew
              </SectionHeading>
              <ul className="m-0 mt-7 flex list-none gap-7 overflow-x-auto p-0 pb-3.5">
                {movie.cast.map((person) => (
                  <CastCard key={person.id} person={person} />
                ))}
              </ul>
            </section>
          )}
        </main>
      )}

      {movie && (
        <LogFilmDialog
          movie={movie}
          open={logOpen}
          onClose={() => setLogOpen(false)}
          onSaved={() => {
            setLogOpen(false)
            setJustLogged(true)
          }}
        />
      )}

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