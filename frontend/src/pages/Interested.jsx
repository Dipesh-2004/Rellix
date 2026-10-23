import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import SiteHeader from '../components/layout/SiteHeader.jsx'
import SiteFooter from '../components/layout/SiteFooter.jsx'
import { useAuth } from '../auth/AuthContext.jsx'

const fmtDate = (iso) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

function daysUntil(iso) {
  const day = new Date(`${iso}T00:00:00`)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return Math.round((day - today) / 86400000)
}

function when(iso) {
  if (!iso) return 'Release date not announced'
  const n = daysUntil(iso)
  if (n <= 0) return fmtDate(iso)
  if (n === 1) return `${fmtDate(iso)} · tomorrow`
  return `${fmtDate(iso)} · in ${n} days`
}

export default function Interested() {
  const { user, loading: authLoading, authApi } = useAuth()
  const [films, setFilms] = useState(null)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState(null)

  useEffect(() => {
    document.title = 'Interested | Reelix'
  }, [])

  useEffect(() => {
    if (authLoading || !user) return
    let active = true
    authApi('/interests')
      .then((data) => active && setFilms(data))
      .catch((err) => active && setError(err.message))
    return () => {
      active = false
    }
  }, [authLoading, user, authApi])

  async function remove(film) {
    setBusyId(film.tmdb_id)
    setError('')
    try {
      await authApi(`/interests/${film.tmdb_id}`, { method: 'DELETE' })
      setFilms((all) => all.filter((f) => f.tmdb_id !== film.tmdb_id))
    } catch (err) {
      setError(err.status === 401 ? 'Your session ended. Please sign in again.' : err.message)
    } finally {
      setBusyId(null)
    }
  }

  return (
    <>
      <SiteHeader />
      <main className="gutter mx-auto max-w-[1100px] pb-20 pt-12 box-content">
        <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-accent">Coming soon</div>
        <h1 className="m-0 mt-2.5 text-[clamp(36px,5vw,56px)] font-extrabold leading-[1.02] tracking-[-0.03em]">
          Films you’re waiting for.
        </h1>
        <p className="mt-4 max-w-[560px] text-[17px] leading-[1.6] text-ink-soft">
          Press <strong className="text-ink">Interested</strong> on a film that isn’t out yet. It stays here until its
          release date, then it leaves this list, and you can log it in your diary.
        </p>

        {!authLoading && !user && (
          <p className="mt-8 text-lg text-ink-soft">
            Please <Link to="/signin" className="font-semibold text-accent underline">sign in</Link> to see your list.
          </p>
        )}

        {error && (
          <p role="alert" className="mt-8 text-danger">
            {error}
          </p>
        )}

        {films?.length === 0 && (
          <div className="mt-10">
            <p className="text-lg text-ink-soft">Nothing here yet. Find an upcoming film and press Interested.</p>
            <Link to="/movies" className="mt-4 inline-flex h-12 items-center rounded-full bg-accent px-7 font-bold text-accent-ink">
              Browse movies
            </Link>
          </div>
        )}

        <ul className="m-0 mt-10 grid list-none grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-x-6 gap-y-10 p-0">
          {films?.map((film) => (
            <li key={film.tmdb_id}>
              <Link
                to={`/movie/${film.tmdb_id}`}
                aria-label={film.title}
                className="block aspect-[2/3] overflow-hidden rounded-2xl border border-line bg-surface-2"
              >
                {film.poster_url && (
                  <img src={film.poster_url} alt="" loading="lazy" className="h-full w-full object-cover" />
                )}
              </Link>
              <h2 className="m-0 mt-3 text-[16px] font-semibold leading-snug">
                <Link to={`/movie/${film.tmdb_id}`} className="hover:text-accent">
                  {film.title}
                </Link>
              </h2>
              <div className="mt-1 text-sm text-accent">{when(film.release_date)}</div>
              <button
                type="button"
                disabled={busyId === film.tmdb_id}
                onClick={() => remove(film)}
                className="mt-2 cursor-pointer border-0 bg-transparent p-0 text-[13px] text-muted hover:text-danger disabled:opacity-50"
              >
                {busyId === film.tmdb_id ? 'Removing…' : 'Not interested'}
              </button>
            </li>
          ))}
        </ul>
      </main>
      <SiteFooter />
    </>
  )
}