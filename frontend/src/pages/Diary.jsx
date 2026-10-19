import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import SiteHeader from '../components/layout/SiteHeader.jsx'
import StarRating from '../components/ui/StarRating.jsx'
import { useAuth } from '../auth/AuthContext.jsx'
import { useApi } from '../lib/useApi.js'

function formatDate(iso) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function EntryRow({ entry }) {
  return (
    <li className="flex gap-6 border-t border-line py-6">
      <Link
        to={`/movie/${entry.tmdb_id}`}
        aria-label={entry.title}
        className="block h-[132px] w-[88px] flex-none overflow-hidden rounded-xl border border-line bg-surface-2"
      >
        {entry.poster_url && <img src={entry.poster_url} alt="" loading="lazy" className="h-full w-full object-cover" />}
      </Link>
      <div className="min-w-0 flex-1">
        <h3 className="m-0 text-xl font-bold tracking-[-0.01em]">
          <Link to={`/movie/${entry.tmdb_id}`} className="hover:text-accent">
            {entry.title}
          </Link>{' '}
          {entry.year && <span className="font-normal text-muted">{entry.year}</span>}
        </h3>
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
          {entry.rating != null && <StarRating value={entry.rating} />}
          <span>Watched {formatDate(entry.watched_on)}</span>
          {entry.rewatch && <span className="rounded-full border border-line-strong px-2.5 py-0.5 text-xs">Rewatch</span>}
        </div>
        {entry.review && <p className="m-0 mt-3 max-w-[680px] text-base leading-relaxed text-ink-soft">{entry.review}</p>}
      </div>
    </li>
  )
}

export default function Diary() {
  const { user, accessToken, loading: authLoading } = useAuth()
  const { data: entries, error, loading } = useApi(accessToken ? '/diary' : null, accessToken)

  useEffect(() => {
    document.title = 'Your diary | Reelix'
  }, [])

  return (
    <>
      <SiteHeader />

      <main className="gutter mx-auto max-w-[1100px] pb-20 pt-12 box-content">
        <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-accent">Your diary</div>
        <h1 className="m-0 mt-2.5 text-[clamp(36px,5vw,56px)] font-extrabold leading-[1.02] tracking-[-0.03em]">
          Every film you’ve watched.
        </h1>

        {!authLoading && !user && (
          <div className="mt-10">
            <p className="text-lg text-ink-soft">Sign in to see your diary.</p>
            <Link to="/signin" className="mt-4 inline-flex h-12 items-center rounded-full bg-accent px-7 font-bold text-accent-ink">
              Sign in
            </Link>
          </div>
        )}

        {user && (
          <>
            {error && (
              <p role="alert" className="mt-8 text-danger">
                {error.status === 401 ? 'Your session ended. Please sign in again.' : error.message}
              </p>
            )}

            <ul className="m-0 mt-10 list-none p-0" aria-busy={loading}>
              {loading &&
                Array.from({ length: 3 }, (_, i) => (
                  <li key={i} aria-hidden="true" className="flex gap-6 border-t border-line py-6">
                    <div className="h-[132px] w-[88px] flex-none animate-pulse rounded-xl bg-surface-2" />
                    <div className="flex-1">
                      <div className="h-5 w-1/3 animate-pulse rounded bg-surface-2" />
                      <div className="mt-3 h-4 w-1/4 animate-pulse rounded bg-surface-2" />
                    </div>
                  </li>
                ))}
              {entries?.map((entry) => (
                <EntryRow key={entry.id} entry={entry} />
              ))}
            </ul>

            {entries?.length === 0 && (
              <div className="mt-10">
                <p className="text-lg text-ink-soft">Your diary is empty. Find a film and press “Log this film”.</p>
                <Link to="/search" className="mt-4 inline-flex h-12 items-center rounded-full bg-accent px-7 font-bold text-accent-ink">
                  Search for a film
                </Link>
              </div>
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