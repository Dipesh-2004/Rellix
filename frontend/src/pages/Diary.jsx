import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import SiteHeader from '../components/layout/SiteHeader.jsx'
import StarRating from '../components/ui/StarRating.jsx'
import LogFilmDialog from '../components/diary/LogFilmDialog.jsx'
import { useAuth } from '../auth/AuthContext.jsx'
import { useApi } from '../lib/useApi.js'

function formatDate(iso) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

const smallButton =
  'h-9 cursor-pointer rounded-full border border-line-strong bg-transparent px-4 text-sm font-semibold text-ink-soft hover:text-accent'

function EntryRow({ entry, confirming, busy, onEdit, onAskDelete, onCancelDelete, onDelete }) {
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

        <div className="mt-4 flex flex-wrap items-center gap-2">
          {confirming ? (
            <>
              <span className="mr-1 text-sm text-ink-soft">Delete this entry for good?</span>
              <button type="button" onClick={onDelete} disabled={busy} className={`${smallButton} !border-danger !text-danger disabled:opacity-60`}>
                {busy ? 'Deleting…' : 'Yes, delete'}
              </button>
              <button type="button" onClick={onCancelDelete} disabled={busy} className={smallButton}>
                Cancel
              </button>
            </>
          ) : (
            <>
              <button type="button" onClick={onEdit} className={smallButton}>
                Edit
              </button>
              <button type="button" onClick={onAskDelete} className={smallButton}>
                Delete
              </button>
            </>
          )}
        </div>
      </div>
    </li>
  )
}

export default function Diary() {
  const { user, authApi, loading: authLoading } = useAuth()
  const { data, error, loading } = useApi(user ? '/diary' : null, { auth: true })

  // A copy of the list we can change right away when you edit or delete something.
  const [entries, setEntries] = useState(null)
  const [editing, setEditing] = useState(null)
  const [confirmId, setConfirmId] = useState(null)
  const [busyId, setBusyId] = useState(null)
  const [actionError, setActionError] = useState('')

  useEffect(() => {
    if (data) setEntries(data)
  }, [data])

  useEffect(() => {
    document.title = 'Your diary | Reelix'
  }, [])

  async function remove(id) {
    setBusyId(id)
    setActionError('')
    try {
      await authApi(`/diary/${id}`, { method: 'DELETE' })
      setEntries((list) => list.filter((e) => e.id !== id))
      setConfirmId(null)
    } catch (err) {
      setActionError(err.status === 401 ? 'Your session ended. Please sign in again.' : err.message)
    } finally {
      setBusyId(null)
    }
  }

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
            {actionError && (
              <p role="alert" className="mt-8 text-danger">
                {actionError}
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
                <EntryRow
                  key={entry.id}
                  entry={entry}
                  confirming={confirmId === entry.id}
                  busy={busyId === entry.id}
                  onEdit={() => setEditing(entry)}
                  onAskDelete={() => setConfirmId(entry.id)}
                  onCancelDelete={() => setConfirmId(null)}
                  onDelete={() => remove(entry.id)}
                />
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

      {editing && (
        <LogFilmDialog
          open
          movie={{ id: editing.tmdb_id, title: editing.title, year: editing.year, poster_url: editing.poster_url }}
          entry={editing}
          onClose={() => setEditing(null)}
          onSaved={(saved) => {
            setEntries((list) => list.map((e) => (e.id === saved.id ? saved : e)))
            setEditing(null)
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