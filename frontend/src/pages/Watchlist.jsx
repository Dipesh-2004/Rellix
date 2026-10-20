import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import SiteHeader from '../components/layout/SiteHeader.jsx'
import BookmarkButton from '../components/ui/BookmarkButton.jsx'
import { useAuth } from '../auth/AuthContext.jsx'
import { useWatchlist } from '../watchlist/WatchlistContext.jsx'
import { useApi } from '../lib/useApi.js'

function WatchlistCard({ item }) {
  const watchlist = useWatchlist()
  const movie = { id: item.tmdb_id, title: item.title, year: item.year, poster_url: item.poster_url }
  // If you remove a film here it fades but stays on the page, so you can add it back by mistake-proof click.
  const stillSaved = watchlist.has(item.tmdb_id)

  return (
    <li className={stillSaved ? '' : 'opacity-45'}>
      <div className="relative aspect-[2/3] overflow-hidden rounded-2xl border border-line bg-surface-2">
        {item.poster_url && <img src={item.poster_url} alt="" loading="lazy" className="h-full w-full object-cover" />}
        <BookmarkButton movie={movie} label={item.title} className="absolute right-2 top-2" />
      </div>
      <h3 className="m-0 mt-3.5 text-[17px] font-semibold">
        <Link to={`/movie/${item.tmdb_id}`} className="hover:text-accent">
          {item.title}
        </Link>
      </h3>
      {item.year && <div className="mt-1 text-sm text-muted">{item.year}</div>}
    </li>
  )
}

export default function Watchlist() {
  const { user, loading: authLoading } = useAuth()
  const { data: items, error, loading } = useApi(user ? '/watchlist' : null, { auth: true })

  useEffect(() => {
    document.title = 'Your watchlist | Reelix'
  }, [])

  return (
    <>
      <SiteHeader />

      <main className="gutter mx-auto max-w-[1100px] pb-20 pt-12 box-content">
        <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-accent">Your watchlist</div>
        <h1 className="m-0 mt-2.5 text-[clamp(36px,5vw,56px)] font-extrabold leading-[1.02] tracking-[-0.03em]">
          Films to watch next.
        </h1>

        {!authLoading && !user && (
          <div className="mt-10">
            <p className="text-lg text-ink-soft">Sign in to see your watchlist.</p>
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

            {items?.length > 0 && (
              <p className="mt-4 text-ink-soft">
                {items.length} {items.length === 1 ? 'film' : 'films'} saved
              </p>
            )}

            <ul
              className="m-0 mt-10 grid list-none grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-x-6 gap-y-10 p-0"
              aria-busy={loading}
            >
              {loading &&
                Array.from({ length: 6 }, (_, i) => (
                  <li key={i} aria-hidden="true">
                    <div className="aspect-[2/3] animate-pulse rounded-2xl bg-surface-2" />
                    <div className="mt-3.5 h-4 w-3/4 animate-pulse rounded bg-surface-2" />
                  </li>
                ))}
              {items?.map((item) => (
                <WatchlistCard key={item.tmdb_id} item={item} />
              ))}
            </ul>

            {items?.length === 0 && (
              <div className="mt-10">
                <p className="text-lg text-ink-soft">Nothing here yet. Press the bookmark on any film to save it.</p>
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