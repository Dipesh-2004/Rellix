import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import SiteHeader from '../components/layout/SiteHeader.jsx'
import { useAuth } from '../auth/AuthContext.jsx'
import { api } from '../lib/api.js'
import { useApi } from '../lib/useApi.js'

const errorText = (err) => (err.status === 401 ? 'Your session ended. Please sign in again.' : err.message)

// A film in the grid. The owner also gets a Remove button.
function FilmTile({ film, isOwner, busy, onRemove }) {
  const id = film.tmdb_id ?? film.id
  return (
    <li>
      <Link
        to={`/movie/${id}`}
        className="block aspect-[2/3] overflow-hidden rounded-xl border border-line bg-surface-2"
      >
        {film.poster_url && (
          <img src={film.poster_url} alt={film.title} loading="lazy" className="h-full w-full object-cover" />
        )}
      </Link>
      <div className="mt-2.5 text-[15px] font-semibold leading-tight">
        <Link to={`/movie/${id}`} className="hover:text-accent">
          {film.title}
        </Link>
      </div>
      {film.year && <div className="text-[13px] text-muted">{film.year}</div>}
      {isOwner && (
        <button
          type="button"
          onClick={() => onRemove(id)}
          disabled={busy}
          className="mt-2 h-9 cursor-pointer rounded-full border border-line-strong bg-transparent px-4 text-[13px] font-semibold text-ink-soft hover:text-danger disabled:opacity-50"
        >
          {busy ? 'Removing…' : 'Remove'}
        </button>
      )}
    </li>
  )
}

// Search box + results with an Add button. Only the owner sees this.
function AddFilms({ listId, inList, onChanged }) {
  const { authApi } = useAuth()
  const [query, setQuery] = useState('')
  const [results, setResults] = useState(null)
  const [searching, setSearching] = useState(false)
  const [busyId, setBusyId] = useState(null)
  const [error, setError] = useState('')
  const timer = useRef(null)

  // Search a moment after you stop typing.
  useEffect(() => {
    clearTimeout(timer.current)
    const q = query.trim()
    if (q.length < 2) {
      setResults(null)
      return
    }
    timer.current = setTimeout(async () => {
      setSearching(true)
      setError('')
      try {
        const data = await api(`/search?q=${encodeURIComponent(q)}&type=movies`)
        setResults((data.movies ?? []).slice(0, 8))
      } catch (err) {
        setError(errorText(err))
      } finally {
        setSearching(false)
      }
    }, 350)
    return () => clearTimeout(timer.current)
  }, [query])

  async function add(movie) {
    setBusyId(movie.id)
    setError('')
    try {
      await authApi(`/lists/${listId}/items/${movie.id}`, {
        method: 'PUT',
        body: { title: movie.title, year: movie.year ?? null, poster_url: movie.poster_url ?? null },
      })
      onChanged()
    } catch (err) {
      setError(errorText(err))
    } finally {
      setBusyId(null)
    }
  }

  return (
    <section aria-labelledby="add-h" className="mt-10 rounded-[20px] border border-line bg-surface p-6">
      <h2 id="add-h" className="m-0 text-[22px] font-extrabold tracking-[-0.02em]">
        Add films
      </h2>
      <label htmlFor="add-search" className="sr-only">
        Search for a film to add
      </label>
      <input
        id="add-search"
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search for a film, for example Inception…"
        className="mt-4 h-12 w-full rounded-full border border-line-strong bg-surface-2 px-5 text-ink placeholder:text-muted"
      />
      {searching && <p className="mt-4 text-sm text-muted">Searching…</p>}
      {error && (
        <p role="alert" className="mt-4 text-sm text-danger">
          {error}
        </p>
      )}
      {results?.length === 0 && !searching && <p className="mt-4 text-ink-soft">No films found.</p>}
      {results?.length > 0 && (
        <ul className="m-0 mt-4 list-none p-0">
          {results.map((movie) => {
            const already = inList.has(movie.id)
            return (
              <li key={movie.id} className="flex items-center gap-4 border-t border-line py-3 first:border-t-0">
                <div className="h-[72px] w-12 flex-none overflow-hidden rounded-md bg-surface-2">
                  {movie.poster_url && <img src={movie.poster_url} alt="" className="h-full w-full object-cover" />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold">{movie.title}</div>
                  {movie.year && <div className="text-sm text-muted">{movie.year}</div>}
                </div>
                <button
                  type="button"
                  onClick={() => add(movie)}
                  disabled={already || busyId === movie.id}
                  className="h-10 cursor-pointer rounded-full border-0 bg-accent px-5 text-sm font-bold text-accent-ink disabled:cursor-default disabled:bg-surface-2 disabled:text-muted"
                >
                  {already ? 'Added ✓' : busyId === movie.id ? 'Adding…' : 'Add'}
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

// Change the name, the description or who can see the list.
function EditPanel({ list, onSaved, onCancel }) {
  const { authApi } = useAuth()
  const [title, setTitle] = useState(list.title)
  const [description, setDescription] = useState(list.description ?? '')
  const [isPublic, setIsPublic] = useState(list.is_public)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function save(e) {
    e.preventDefault()
    if (!title.trim()) return
    setSaving(true)
    setError('')
    try {
      await authApi(`/lists/${list.id}`, {
        method: 'PATCH',
        body: { title: title.trim(), description: description.trim() || null, is_public: isPublic },
      })
      onSaved()
    } catch (err) {
      setError(errorText(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={save} className="mt-6 max-w-[560px] rounded-[20px] border border-line bg-surface p-6">
      <label htmlFor="edit-title" className="text-sm font-semibold">
        Name
      </label>
      <input
        id="edit-title"
        value={title}
        maxLength={100}
        onChange={(e) => setTitle(e.target.value)}
        className="mt-2 h-12 w-full rounded-xl border border-line-strong bg-surface-2 px-4 text-ink"
      />
      <label htmlFor="edit-desc" className="mt-4 block text-sm font-semibold">
        Description
      </label>
      <textarea
        id="edit-desc"
        value={description}
        maxLength={500}
        rows={3}
        onChange={(e) => setDescription(e.target.value)}
        className="mt-2 w-full rounded-xl border border-line-strong bg-surface-2 px-4 py-3 text-ink"
      />
      <label className="mt-4 flex cursor-pointer items-center gap-3 text-sm">
        <input type="checkbox" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} />
        Public. Anyone can see this list.
      </label>
      {error && (
        <p role="alert" className="mt-3 text-sm text-danger">
          {error}
        </p>
      )}
      <div className="mt-5 flex gap-3">
        <button
          type="submit"
          disabled={saving || !title.trim()}
          className="h-11 cursor-pointer rounded-full border-0 bg-accent px-6 font-bold text-accent-ink disabled:opacity-50"
        >
          {saving ? 'Saving…' : 'Save'}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="h-11 cursor-pointer rounded-full border border-line-strong bg-transparent px-6 font-semibold text-ink"
        >
          Cancel
        </button>
      </div>
    </form>
  )
}

export default function ListDetail() {
  const { id } = useParams()
  const { user, loading: authLoading, authApi } = useAuth()
  const navigate = useNavigate()

  const [version, setVersion] = useState(0)
  const [editing, setEditing] = useState(false)
  const [removingId, setRemovingId] = useState(null)
  const [actionError, setActionError] = useState('')

  // The extra ?v= and &u= only force a fresh load. The backend ignores them.
  const { data: list, error, loading } = useApi(
    authLoading ? null : `/lists/${id}?v=${version}&u=${user?.username ?? ''}`,
    { auth: true },
  )

  useEffect(() => {
    document.title = list ? `${list.title} | Reelix` : 'Reelix'
  }, [list])

  const films = list?.items ?? list?.films ?? []
  const inList = new Set(films.map((f) => f.tmdb_id ?? f.id))
  const reload = () => setVersion((v) => v + 1)

  async function removeFilm(filmId) {
    setRemovingId(filmId)
    setActionError('')
    try {
      await authApi(`/lists/${id}/items/${filmId}`, { method: 'DELETE' })
      reload()
    } catch (err) {
      setActionError(errorText(err))
    } finally {
      setRemovingId(null)
    }
  }

  async function deleteList() {
    if (!window.confirm('Delete this list? This cannot be undone.')) return
    try {
      await authApi(`/lists/${id}`, { method: 'DELETE' })
      navigate('/lists')
    } catch (err) {
      setActionError(errorText(err))
    }
  }

  return (
    <>
      <SiteHeader />

      <main className="gutter mx-auto max-w-[1280px] pb-20 pt-12 box-content">
        <Link to="/lists" className="text-sm font-semibold text-ink-soft hover:text-accent">
          ← All lists
        </Link>

        {loading && !list && <p className="mt-8 text-ink-soft">Loading…</p>}

        {error && (
          <div role="alert" className="mt-8">
            <h1 className="m-0 text-4xl font-extrabold tracking-[-0.03em]">We couldn’t find that list.</h1>
            <p className="mt-3 text-ink-soft">{error.message}</p>
          </div>
        )}

        {list && (
          <>
            <div className="mt-6 flex flex-wrap items-end justify-between gap-6">
              <div className="min-w-0 max-w-[720px]">
                <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-accent">
                  List{!list.is_public && ' · Private'}
                </div>
                <h1 className="m-0 mt-2.5 text-[clamp(36px,5vw,56px)] font-extrabold leading-[1.02] tracking-[-0.03em]">
                  {list.title}
                </h1>
                {list.description && <p className="mt-4 text-[17px] leading-[1.6] text-ink-soft">{list.description}</p>}
                <div className="mt-3 text-sm text-muted">
                  {films.length} {films.length === 1 ? 'film' : 'films'}
                  {list.owner_username && (
                    <>
                      {' · by '}
                      <Link to={`/u/${list.owner_username}`} className="hover:text-accent">
                        {list.owner_display_name || `@${list.owner_username}`}
                      </Link>
                    </>
                  )}
                </div>
              </div>

              {list.is_owner && (
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setEditing((v) => !v)}
                    className="h-11 cursor-pointer rounded-full border border-line-strong bg-transparent px-6 font-semibold text-ink"
                  >
                    Edit list
                  </button>
                  <button
                    type="button"
                    onClick={deleteList}
                    className="h-11 cursor-pointer rounded-full border border-line-strong bg-transparent px-6 font-semibold text-danger"
                  >
                    Delete list
                  </button>
                </div>
              )}
            </div>

            {actionError && (
              <p role="alert" className="mt-4 text-sm text-danger">
                {actionError}
              </p>
            )}

            {list.is_owner && editing && (
              <EditPanel
                list={list}
                onCancel={() => setEditing(false)}
                onSaved={() => {
                  setEditing(false)
                  reload()
                }}
              />
            )}

            {list.is_owner && <AddFilms listId={list.id} inList={inList} onChanged={reload} />}

            {films.length > 0 ? (
              <ul className="m-0 mt-10 grid list-none grid-cols-[repeat(auto-fill,minmax(160px,1fr))] gap-x-5 gap-y-8 p-0">
                {films.map((film) => (
                  <FilmTile
                    key={film.tmdb_id ?? film.id}
                    film={film}
                    isOwner={list.is_owner}
                    busy={removingId === (film.tmdb_id ?? film.id)}
                    onRemove={removeFilm}
                  />
                ))}
              </ul>
            ) : (
              <p className="mt-10 text-lg text-ink-soft">
                {list.is_owner ? 'This list is empty. Search above to add your first film.' : 'This list is empty.'}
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