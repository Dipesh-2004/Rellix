import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext.jsx'

const message = (err) => (err.status === 401 ? 'Your session ended. Please sign in again.' : err.message)

function Body({ movie, onClose }) {
  const { authApi } = useAuth()
  const [lists, setLists] = useState(null)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState(null)
  const [newTitle, setNewTitle] = useState('')
  const [creating, setCreating] = useState(false)

  const snapshot = { title: movie.title, year: movie.year ?? null, poster_url: movie.poster_url ?? null }

  // Load your lists, with a mark on the ones that already contain this film.
  useEffect(() => {
    let active = true
    authApi(`/lists/mine?film=${movie.id}`)
      .then((data) => active && setLists(data))
      .catch((err) => active && setError(message(err)))
    return () => {
      active = false
    }
  }, [authApi, movie.id])

  async function toggle(list) {
    setBusyId(list.id)
    setError('')
    try {
      if (list.has_film) {
        await authApi(`/lists/${list.id}/items/${movie.id}`, { method: 'DELETE' })
      } else {
        await authApi(`/lists/${list.id}/items/${movie.id}`, { method: 'PUT', body: snapshot })
      }
      setLists((all) =>
        all.map((l) =>
          l.id === list.id
            ? { ...l, has_film: !l.has_film, film_count: l.film_count + (l.has_film ? -1 : 1) }
            : l,
        ),
      )
    } catch (err) {
      setError(message(err))
    } finally {
      setBusyId(null)
    }
  }

  async function createAndAdd(e) {
    e.preventDefault()
    const title = newTitle.trim()
    if (!title) return
    setCreating(true)
    setError('')
    try {
      const created = await authApi('/lists', { method: 'POST', body: { title, description: null, is_public: true } })
      await authApi(`/lists/${created.id}/items/${movie.id}`, { method: 'PUT', body: snapshot })
      setLists((all) => [{ ...created, has_film: true, film_count: 1 }, ...(all ?? [])])
      setNewTitle('')
    } catch (err) {
      setError(message(err))
    } finally {
      setCreating(false)
    }
  }

  return (
    <div className="w-[min(480px,92vw)] p-7">
      <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-accent">Add to list</div>
      <h2 className="m-0 mt-2 text-2xl font-extrabold tracking-[-0.02em]">
        {movie.title} {movie.year && <span className="font-normal text-muted">{movie.year}</span>}
      </h2>

      <div className="mt-5 max-h-[300px] overflow-y-auto">
        {!lists && !error && <p className="text-ink-soft">Loading your lists…</p>}
        {lists?.length === 0 && <p className="text-ink-soft">You don’t have a list yet. Create your first one below.</p>}
        <ul className="m-0 list-none p-0">
          {lists?.map((list) => (
            <li key={list.id}>
              <button
                type="button"
                onClick={() => toggle(list)}
                disabled={busyId === list.id}
                aria-pressed={list.has_film}
                className="flex w-full cursor-pointer items-center gap-3 rounded-xl border-0 bg-transparent px-2 py-3 text-left text-ink hover:bg-surface-2 disabled:opacity-60"
              >
                <span
                  aria-hidden="true"
                  className={`grid h-6 w-6 flex-none place-items-center rounded-md border text-sm font-bold ${
                    list.has_film ? 'border-accent bg-accent text-accent-ink' : 'border-line-strong'
                  }`}
                >
                  {list.has_film ? '✓' : ''}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{list.title}</span>
                  <span className="block text-sm text-muted">
                    {list.film_count} {list.film_count === 1 ? 'film' : 'films'}
                    {!list.is_public && ' · Private'}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      <form onSubmit={createAndAdd} className="mt-5 flex gap-3 border-t border-line pt-5">
        <label htmlFor="new-list" className="sr-only">
          Name for a new list
        </label>
        <input
          id="new-list"
          type="text"
          value={newTitle}
          maxLength={100}
          onChange={(e) => setNewTitle(e.target.value)}
          placeholder="New list name…"
          className="h-11 min-w-0 flex-1 rounded-full border border-line-strong bg-surface-2 px-4 text-ink placeholder:text-muted"
        />
        <button
          type="submit"
          disabled={creating || !newTitle.trim()}
          className="h-11 cursor-pointer rounded-full border-0 bg-accent px-5 text-sm font-bold text-accent-ink disabled:opacity-50"
        >
          {creating ? 'Creating…' : 'Create'}
        </button>
      </form>

      {error && (
        <p role="alert" className="mt-4 text-sm text-danger">
          {error}
        </p>
      )}

      <div className="mt-6 flex items-center justify-between">
        <Link to="/lists" className="text-sm font-semibold hover:text-accent">
          Manage my lists
        </Link>
        <button
          type="button"
          onClick={onClose}
          className="h-11 cursor-pointer rounded-full border border-line-strong bg-transparent px-6 font-semibold text-ink"
        >
          Done
        </button>
      </div>
    </div>
  )
}

export default function AddToListDialog({ movie, open, onClose }) {
  const ref = useRef(null)

  // The browser's built-in <dialog> handles focus, the Esc key and the dark backdrop for us.
  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      className="m-auto rounded-3xl border border-line-strong bg-surface p-0 text-ink backdrop:bg-black/70"
    >
      {open && <Body movie={movie} onClose={onClose} />}
    </dialog>
  )
}