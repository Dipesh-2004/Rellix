import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../../auth/AuthContext.jsx'

// Pick 0.5 to 5 stars. Each star has two invisible buttons: left half and right half.
function HalfStarPicker({ value, onChange }) {
  return (
    <div className="flex items-center gap-1" role="group" aria-label="Your rating">
      {[1, 2, 3, 4, 5].map((star) => {
        const fill = value >= star ? '100%' : value === star - 0.5 ? '50%' : '0%'
        return (
          <span key={star} className="relative inline-block h-9 w-9 text-[36px] leading-9">
            <span aria-hidden="true" className="absolute inset-0 text-line-strong">★</span>
            <span aria-hidden="true" className="absolute inset-0 overflow-hidden text-accent" style={{ width: fill }}>★</span>
            <button
              type="button"
              aria-label={`${star - 0.5} stars`}
              onClick={() => onChange(value === star - 0.5 ? 0 : star - 0.5)}
              className="absolute inset-y-0 left-0 w-1/2 cursor-pointer border-0 bg-transparent"
            />
            <button
              type="button"
              aria-label={`${star} stars`}
              onClick={() => onChange(value === star ? 0 : star)}
              className="absolute inset-y-0 right-0 w-1/2 cursor-pointer border-0 bg-transparent"
            />
          </span>
        )
      })}
      <span className="ml-3 text-sm text-muted">{value ? `${value} / 5` : 'Not rated'}</span>
    </div>
  )
}

function today() {
  // Today's date on the member's own computer, as YYYY-MM-DD.
  return new Date().toLocaleDateString('en-CA')
}

function LogForm({ movie, entry, onClose, onSaved }) {
  const { authApi } = useAuth()
  const editing = Boolean(entry)

  const [rating, setRating] = useState(entry?.rating ?? 0)
  const [watchedOn, setWatchedOn] = useState(entry?.watched_on ?? today())
  const [review, setReview] = useState(entry?.review ?? '')
  const [rewatch, setRewatch] = useState(entry?.rewatch ?? false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function submit(e) {
    e.preventDefault()
    setSaving(true)
    setError('')
    try {
      const saved = editing
        ? await authApi(`/diary/${entry.id}`, {
            method: 'PATCH',
            body: {
              rating: rating || null,
              review: review.trim() || null,
              watched_on: watchedOn,
              rewatch,
            },
          })
        : await authApi('/diary', {
            method: 'POST',
            body: {
              tmdb_id: movie.id,
              title: movie.title,
              year: movie.year ?? null,
              poster_url: movie.poster_url ?? null,
              rating: rating || null,
              review: review.trim() || null,
              watched_on: watchedOn,
              rewatch,
            },
          })
      onSaved(saved)
    } catch (err) {
      setError(err.status === 401 ? 'Your session ended. Please sign in again.' : err.message)
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="w-[min(560px,92vw)] p-7">
      <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-accent">
        {editing ? 'Edit entry' : 'Log this film'}
      </div>
      <h2 className="m-0 mt-2 text-3xl font-extrabold tracking-[-0.025em]">
        {movie.title} {movie.year && <span className="font-normal text-muted">{movie.year}</span>}
      </h2>

      <div className="mt-6">
        <HalfStarPicker value={rating} onChange={setRating} />
      </div>

      <label className="mt-6 block text-sm font-semibold" htmlFor="watched-on">
        Watched on
      </label>
      <input
        id="watched-on"
        type="date"
        value={watchedOn}
        max={today()}
        required
        onChange={(e) => setWatchedOn(e.target.value)}
        className="mt-2 h-12 rounded-xl border border-line-strong bg-surface-2 px-4 text-ink"
      />

      <label className="mt-6 block text-sm font-semibold" htmlFor="review">
        Review <span className="font-normal text-muted">(optional)</span>
      </label>
      <textarea
        id="review"
        value={review}
        maxLength={5000}
        onChange={(e) => setReview(e.target.value)}
        rows={4}
        placeholder="What did you think?"
        className="mt-2 w-full resize-y rounded-xl border border-line-strong bg-surface-2 p-4 text-ink placeholder:text-muted"
      />

      <label className="mt-4 flex cursor-pointer items-center gap-3 text-[15px]">
        <input type="checkbox" checked={rewatch} onChange={(e) => setRewatch(e.target.checked)} className="h-5 w-5 accent-[#D6F24A]" />
        I’ve watched this before
      </label>

      {error && (
        <p role="alert" className="mt-4 text-sm text-danger">
          {error}
        </p>
      )}

      <div className="mt-7 flex justify-end gap-3">
        <button
          type="button"
          onClick={onClose}
          className="h-12 cursor-pointer rounded-full border border-line-strong bg-transparent px-6 font-semibold text-ink"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className="h-12 cursor-pointer rounded-full border-0 bg-accent px-7 font-bold text-accent-ink disabled:opacity-60"
        >
          {saving ? 'Saving…' : editing ? 'Save changes' : 'Save to diary'}
        </button>
      </div>
    </form>
  )
}

// movie: { id, title, year, poster_url }.  entry: pass an existing diary entry to edit it.
export default function LogFilmDialog({ movie, entry, open, onClose, onSaved }) {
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
      {open && <LogForm movie={movie} entry={entry} onClose={onClose} onSaved={onSaved} />}
    </dialog>
  )
}