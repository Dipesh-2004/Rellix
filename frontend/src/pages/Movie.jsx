import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import SiteHeader from '../components/layout/SiteHeader.jsx'
import SiteFooter from '../components/layout/SiteFooter.jsx'
import StarRating from '../components/ui/StarRating.jsx'
import ReportButton from '../components/ui/ReportButton.jsx'
import ZoomImage from '../components/ui/ZoomImage.jsx'
import TrailerDialog from '../components/movie/TrailerDialog.jsx'
import WhereToWatch from '../components/movie/WhereToWatch.jsx'
import LogFilmDialog from '../components/diary/LogFilmDialog.jsx'
import AddToListDialog from '../components/lists/AddToListDialog.jsx'
import { useAuthGate } from '../components/auth/AuthGate.jsx'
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

function formatDate(iso) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

// "5 min ago", "3 hours ago", "2 days ago".
function timeAgo(iso) {
  const secs = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000))
  if (secs < 60) return 'just now'
  const mins = Math.floor(secs / 60)
  if (mins < 60) return `${mins} min ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours} ${hours === 1 ? 'hour' : 'hours'} ago`
  const days = Math.floor(hours / 24)
  return `${days} ${days === 1 ? 'day' : 'days'} ago`
}

// 137 minutes becomes "2h 17m".
function runtimeText(min) {
  if (!min) return null
  const h = Math.floor(min / 60)
  const m = min % 60
  if (!h) return `${m}m`
  return m ? `${h}h ${m}m` : `${h}h`
}

// How many days until a date. Today is 0, tomorrow is 1.
function daysUntil(iso) {
  const day = new Date(`${iso}T00:00:00`)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return Math.round((day - today) / 86400000)
}

// The badge text for a film that is not out yet.
function comingText(iso) {
  if (!iso) return 'Coming soon · release date not announced'
  const n = daysUntil(iso)
  const when = n <= 0 ? '' : n === 1 ? ' · tomorrow' : ` · in ${n} days`
  return `Coming ${formatDate(iso)}${when}`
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

// One small fact under the title: a grey label with a bold value. Nothing is shown when there is no value.
function InfoItem({ label, children }) {
  if (!children) return null
  return (
    <div>
      <div className="text-sm text-ink-soft">{label}</div>
      <div className="mt-1 text-base font-bold text-ink">{children}</div>
    </div>
  )
}

// One cast or crew member, in a round photo. Click to open their page.
// Visitors who aren't signed in get the "join Reelix" popup instead.
// The photo lines up with the top, so heads and hair are not cut off. "big" is the larger size used for crew.
function CastCard({ person, gate, big = false }) {
  return (
    <li className={big ? 'w-[180px] flex-none text-center' : 'w-[132px] flex-none'}>
      <Link
        to={`/person/${person.id}`}
        onClick={(e) => {
          if (!gate('see full details about the cast and crew')) e.preventDefault()
        }}
        className="group block"
      >
        <div
          className={`grid place-items-center overflow-hidden rounded-full border border-line bg-surface-2 font-extrabold text-muted group-hover:border-accent ${
            big ? 'mx-auto h-[160px] w-[160px] text-[42px]' : 'h-28 w-28 text-[30px]'
          }`}
        >
          {person.profile_url ? (
            <img
              src={person.profile_url}
              alt=""
              loading="lazy"
              className="h-full w-full object-cover object-top"
            />
          ) : (
            initials(person.name)
          )}
        </div>
        <div className={`mt-3 font-semibold leading-tight group-hover:text-accent ${big ? 'text-[17px]' : 'text-[15px]'}`}>
          {person.name}
        </div>
        {person.character && (
          <div className={`mt-0.5 text-muted ${big ? 'text-[15px] font-semibold' : 'text-[13px]'}`}>
            {person.character}
          </div>
        )}
      </Link>
    </li>
  )
}

// Ten bars: how many members gave ½ star, 1 star, ... 5 stars.
function RatingBars({ distribution }) {
  const tallest = Math.max(...distribution, 1)
  return (
    <>
      <div
        role="img"
        aria-label={`Rating distribution: ${distribution.join(', ')} ratings from half a star to five stars`}
        className="mt-5 flex h-[84px] items-end gap-1"
      >
        {distribution.map((n, i) => (
          <span
            key={i}
            className="block flex-1 rounded-t-[3px] bg-accent opacity-85"
            style={{ height: `${Math.max(4, Math.round((n / tallest) * 84))}px` }}
          />
        ))}
      </div>
      <div className="mt-2 flex justify-between text-xs text-muted">
        <span>½ ★</span>
        <span>★★★★★</span>
      </div>
    </>
  )
}

const likeCount = (n) => `${n} ${n === 1 ? 'like' : 'likes'}`

// The small round buttons in the row under a review.
const actionButton =
  'inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border-0 bg-transparent px-3.5 text-sm font-semibold transition-colors hover:bg-surface-2'

function HeartIcon({ filled }) {
  return (
    <svg
      aria-hidden="true"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
    >
      <path d="M12 21s-7.5-4.6-9.5-9.2C1.1 8.5 3 5 6.4 5c2 0 3.6 1.1 5.6 3.2C14 6.1 15.6 5 17.6 5 21 5 22.9 8.5 21.5 11.8 19.5 16.4 12 21 12 21z" />
    </svg>
  )
}

// The heart under a review. It changes at once, and goes back if the server says no.
// A visitor who isn't signed in gets the sign-up popup instead.
function LikeButton({ review, isOwn, gate }) {
  const { authApi } = useAuth()
  const [state, setState] = useState({ likes: review.likes, liked: review.liked })
  const [busy, setBusy] = useState(false)

  // If the page loads fresh numbers (for example after you log a film), use them.
  useEffect(() => {
    setState({ likes: review.likes, liked: review.liked })
  }, [review.likes, review.liked])

  // You can't like your own review, so you just see the count.
  if (isOwn) {
    return (
      <span className="inline-flex h-10 items-center gap-2 px-3.5 text-sm font-semibold text-muted" title={likeCount(state.likes)}>
        <HeartIcon filled={false} />
        {state.likes}
        <span className="sr-only">{state.likes === 1 ? 'like' : 'likes'}</span>
      </span>
    )
  }

  async function toggle() {
    if (!gate('like reviews')) return
    if (busy) return
    const was = state.liked
    setBusy(true)
    setState((s) => ({ likes: s.likes + (was ? -1 : 1), liked: !was }))
    try {
      const result = await authApi(`/reviews/${review.id}/like`, { method: was ? 'DELETE' : 'PUT' })
      setState({ likes: result.likes, liked: result.liked })
    } catch {
      setState((s) => ({ likes: s.likes + (was ? 1 : -1), liked: was }))
    } finally {
      setBusy(false)
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={state.liked}
      aria-label={`${state.liked ? 'Unlike' : 'Like'} this review. ${likeCount(state.likes)}`}
      title={state.liked ? 'Unlike' : 'Like'}
      className={`${actionButton} ${state.liked ? 'text-accent' : 'text-muted hover:text-ink'}`}
    >
      <HeartIcon filled={state.liked} />
      {state.likes}
    </button>
  )
}

// The replies under one review: the list, and a box to write a new one.
// It loads only when you open it. "onCount" tells the review card the real number of replies.
function CommentsThread({ reviewId, onCount }) {
  const { authApi } = useAuth()
  const [items, setItems] = useState(null)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let alive = true
    authApi(`/reviews/${reviewId}/comments`, { method: 'GET' })
      .then((data) => {
        if (!alive) return
        setItems(data)
        onCount(data.length)
      })
      .catch((err) => alive && setError(err.status === 401 ? 'Your session ended. Please sign in again.' : err.message))
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reviewId])

  async function post(e) {
    e.preventDefault()
    const body = text.trim()
    if (!body || busy) return
    setBusy(true)
    setError('')
    try {
      const created = await authApi(`/reviews/${reviewId}/comments`, { method: 'POST', body: { body } })
      const next = [...(items ?? []), created]
      setItems(next)
      onCount(next.length)
      setText('')
    } catch (err) {
      setError(err.status === 401 ? 'Your session ended. Please sign in again.' : err.message)
    } finally {
      setBusy(false)
    }
  }

  async function remove(id) {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      await authApi(`/reviews/${reviewId}/comments/${id}`, { method: 'DELETE' })
      const next = (items ?? []).filter((c) => c.id !== id)
      setItems(next)
      onCount(next.length)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="border-t border-line pt-4">
      {!items && !error && <p className="m-0 text-sm text-muted">Loading…</p>}

      {items && items.length === 0 && <p className="m-0 text-sm text-muted">No comments yet. Be the first.</p>}

      {items && items.length > 0 && (
        <ul className="m-0 flex list-none flex-col gap-4 p-0">
          {items.map((c) => (
            <li key={c.id} className="flex gap-3">
              <div className="grid h-8 w-8 flex-none place-items-center rounded-full border border-line-strong bg-surface-2 text-[13px] font-bold text-accent">
                {c.username[0].toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline gap-x-2 text-sm">
                  <Link to={`/u/${c.username}`} className="font-semibold hover:text-accent">
                    {c.display_name || c.username}
                  </Link>
                  <span className="text-xs text-muted">{timeAgo(c.created_at)}</span>
                  {c.can_delete && (
                    <button
                      type="button"
                      onClick={() => remove(c.id)}
                      disabled={busy}
                      className="ml-auto cursor-pointer border-0 bg-transparent p-0 text-xs font-semibold text-muted hover:text-danger disabled:opacity-60"
                    >
                      Delete
                    </button>
                  )}
                </div>
                <p className="m-0 mt-0.5 whitespace-pre-line break-words text-[15px] leading-[1.5] text-ink-soft">{c.body}</p>
              </div>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={post} className="mt-4">
        <label htmlFor={`comment-${reviewId}`} className="sr-only">
          Write a comment
        </label>
        <textarea
          id={`comment-${reviewId}`}
          value={text}
          maxLength={500}
          rows={2}
          onChange={(e) => setText(e.target.value)}
          placeholder="Write a comment…"
          className="w-full resize-y rounded-xl border border-line-strong bg-surface-2 p-3 text-[15px] text-ink placeholder:text-muted"
        />
        <div className="mt-2 flex items-center justify-between gap-3">
          <span className="text-xs text-muted">{text.length} / 500</span>
          <button
            type="submit"
            disabled={busy || !text.trim()}
            className="h-10 cursor-pointer rounded-full border-0 bg-accent px-6 text-sm font-bold text-accent-ink disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy ? 'Posting…' : 'Post'}
          </button>
        </div>
        {error && (
          <p role="alert" className="mt-2 text-sm text-danger">
            {error}
          </p>
        )}
      </form>
    </div>
  )
}

function ReviewCard({ review, me, onEdit, gate }) {
  const name = review.display_name || review.username
  const isOwn = me === review.username
  const [open, setOpen] = useState(false)
  const [commentCount, setCommentCount] = useState(review.comments ?? 0)

  // If the page loads fresh numbers (for example after you log a film), use them.
  useEffect(() => {
    setCommentCount(review.comments ?? 0)
  }, [review.comments])

  return (
    <article className="flex flex-col gap-4 rounded-[20px] border border-line bg-surface p-6">
      <div className="flex items-center gap-3">
        <div className="grid h-11 w-11 flex-none place-items-center rounded-full border border-line-strong bg-surface-2 text-base font-bold text-accent">
          {review.username[0].toUpperCase()}
        </div>
        <div className="min-w-0">
          <Link to={`/u/${review.username}`} className="block truncate text-[15px] font-semibold hover:text-accent">
            {name}
            {isOwn && <span className="ml-2 text-xs font-normal text-muted">(you)</span>}
          </Link>
          <div className="flex items-center gap-2 text-sm text-muted">
            {review.rating != null && <StarRating value={review.rating} className="text-sm" />}
            <span>{formatDate(review.watched_on)}</span>
          </div>
        </div>
      </div>

      <p className="m-0 whitespace-pre-line text-base leading-[1.6] text-ink">{review.review}</p>

      {/* Heart, comments, and edit or report. A thin line above separates them from the text. */}
      <div className="-mx-1.5 mt-auto flex items-center justify-between gap-2 border-t border-line pt-3">
        <div className="flex items-center">
          <LikeButton review={review} isOwn={isOwn} gate={gate} />
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-label={`Comments, ${commentCount}`}
            title="Comments"
            className={`${actionButton} ${open ? 'text-accent' : 'text-muted hover:text-ink'}`}
          >
            <svg
              aria-hidden="true"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill={open ? 'currentColor' : 'none'}
              stroke="currentColor"
              strokeWidth="2"
              strokeLinejoin="round"
            >
              <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" />
            </svg>
            {commentCount}
          </button>
        </div>

        {isOwn ? (
          <button
            type="button"
            onClick={() => onEdit(review)}
            className={`${actionButton} text-muted hover:text-accent`}
          >
            <svg
              aria-hidden="true"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinejoin="round"
              strokeLinecap="round"
            >
              <path d="M4 20h4L19 9l-4-4L4 16v4z" />
            </svg>
            Edit
          </button>
        ) : (
          <ReportButton entryId={review.id} />
        )}
      </div>

      {open && <CommentsThread reviewId={review.id} onCount={setCommentCount} />}
    </article>
  )
}

// What a visitor who isn't signed in sees instead of the reviews: empty placeholder cards with a button.
// No real review text is put on the page for them.
function LockedReviews({ count, gate }) {
  const cards = Math.min(Math.max(count, 1), 3)
  return (
    <div className="relative mt-7">
      <div aria-hidden="true" className="grid select-none grid-cols-[repeat(auto-fit,minmax(300px,1fr))] gap-5 opacity-40 blur-[2px]">
        {Array.from({ length: cards }).map((_, i) => (
          <div key={i} className="flex flex-col gap-3.5 rounded-[20px] border border-line bg-surface p-6">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-surface-2" />
              <div className="flex-1">
                <div className="h-3.5 w-1/3 rounded bg-surface-2" />
                <div className="mt-2 h-3 w-1/4 rounded bg-surface-2" />
              </div>
            </div>
            <div className="h-3.5 w-full rounded bg-surface-2" />
            <div className="h-3.5 w-11/12 rounded bg-surface-2" />
            <div className="h-3.5 w-2/3 rounded bg-surface-2" />
          </div>
        ))}
      </div>
      <div className="absolute inset-0 grid place-items-center px-4">
        <div className="max-w-[420px] rounded-2xl border border-line-strong bg-bg/90 p-6 text-center backdrop-blur-sm">
          <div className="text-lg font-bold">
            {count > 0 ? `${count} ${count === 1 ? 'member has' : 'members have'} reviewed this film` : 'Reviews are for members'}
          </div>
          <p className="m-0 mt-1.5 text-sm text-ink-soft">Join Reelix, it’s free, to read what others are saying.</p>
          <button
            type="button"
            onClick={() => gate('read reviews from other members')}
            className="mt-4 h-12 cursor-pointer rounded-full border-0 bg-accent px-7 text-[15px] font-bold text-accent-ink"
          >
            Sign up to read reviews
          </button>
        </div>
      </div>
    </div>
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

const secondaryButton =
  'inline-flex h-[52px] cursor-pointer items-center gap-2.5 rounded-full border bg-bg/40 px-7 text-base font-semibold backdrop-blur-sm'

export default function Movie() {
  const { id } = useParams()
  const { data: movie, error, loading } = useApi(`/movies/${id}`)
  const { user, loading: authLoading, authApi } = useAuth()
  const watchlist = useWatchlist()
  const navigate = useNavigate()
  const { gate, authDialog } = useAuthGate()

  const [logOpen, setLogOpen] = useState(false)
  const [listOpen, setListOpen] = useState(false)
  const [trailerOpen, setTrailerOpen] = useState(false)
  const [editing, setEditing] = useState(null) // the review being edited, if any
  const [justLogged, setJustLogged] = useState(false)
  const [watchlistBusy, setWatchlistBusy] = useState(false)
  const [watchlistError, setWatchlistError] = useState('')
  const [interested, setInterested] = useState(false)
  const [interestBusy, setInterestBusy] = useState(false)
  const [interestCount, setInterestCount] = useState(0)

  // What Reelix members think. "version" goes up after you log or edit, so these numbers reload.
  // The extra ?v= and &u= only make the address different. The backend ignores them.
  const [version, setVersion] = useState(0)
  const { data: community } = useApi(
    authLoading ? null : `/movies/${id}/community?v=${version}&u=${user?.username ?? ''}`,
    { auth: true },
  )

  // The films you are waiting for, so this page knows whether to show "Interested" as pressed.
  const { data: interestIds } = useApi(
    authLoading || !user ? null : `/interests/ids?u=${user.username}`,
    { auth: true },
  )

  // How many members are waiting for this film.
  const { data: interestStats } = useApi(`/interests/count/${id}`)

  useEffect(() => {
    if (interestStats) setInterestCount(interestStats.count)
  }, [interestStats])

  useEffect(() => {
    document.title = movie ? `${movie.title} | Reelix` : 'Reelix'
  }, [movie])

  // Moving to another film clears the messages from the previous one.
  useEffect(() => {
    setJustLogged(false)
    setWatchlistError('')
    setEditing(null)
    setListOpen(false)
    setTrailerOpen(false)
    setInterested(false)
    setInterestCount(0)
  }, [id])

  useEffect(() => {
    if (!user) setInterested(false)
    else if (interestIds && movie) setInterested(interestIds.includes(movie.id))
  }, [interestIds, movie?.id, user])

  const onWatchlist = movie ? watchlist.has(movie.id) : false
  const notReleased = movie ? movie.released === false : false
  const hasHero = Boolean(movie?.backdrop_url)
  // A visitor who isn't signed in (once we know that for sure)
  const visitor = !authLoading && !user

  // The crew: director, writers, producers, music, cinematography, editor. Each has a photo and their role(s).
  const crew = (movie?.crew ?? []).map((c) => ({ ...c, character: c.job }))

  function openLog() {
    if (!gate('log films and write reviews')) return
    setLogOpen(true)
  }

  function openLists() {
    if (!gate('add films to your lists')) return
    setListOpen(true)
  }

  async function toggleWatchlist() {
    if (!gate('save films to your watchlist')) return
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

  // "Interested" in a film that is not out yet. The button and the number change at once, and go back if it fails.
  async function toggleInterest() {
    if (!gate('get told when films you’re waiting for are out')) return
    if (interestBusy) return
    const was = interested
    setInterestBusy(true)
    setWatchlistError('')
    setInterested(!was)
    setInterestCount((n) => Math.max(0, n + (was ? -1 : 1)))
    try {
      await authApi(`/interests/${movie.id}`, { method: was ? 'DELETE' : 'PUT' })
    } catch (err) {
      setInterested(was)
      setInterestCount((n) => Math.max(0, n + (was ? 1 : -1)))
      setWatchlistError(err.status === 401 ? 'Your session ended. Please sign in again.' : err.message)
    } finally {
      setInterestBusy(false)
    }
  }

  // The poster, the title with its facts and buttons, and the ratings card.
  // On a film with a backdrop these sit at the bottom of the full picture. Without one, they sit on the plain page.
  const topRow = movie && (
    <div className={`gutter relative z-10 flex flex-wrap items-end gap-x-12 gap-y-8 pb-12 ${hasHero ? 'pt-4' : 'pt-10'}`}>
      <div className="aspect-[2/3] w-[260px] max-w-full flex-none overflow-hidden rounded-[18px] border border-line-strong bg-surface-2 shadow-[0_24px_60px_rgba(0,0,0,0.55)]">
        {movie.poster_url && (
          <ZoomImage
            src={movie.poster_url}
            alt={`${movie.title} poster`}
            className="h-full w-full"
            imgClassName="h-full w-full object-cover"
          />
        )}
      </div>

      <div className="min-w-0 max-w-[680px] flex-1 basis-[440px]">
        {notReleased && (
          <div className="mb-4 inline-flex items-center rounded-full border border-accent bg-bg/50 px-4 py-1.5 text-sm font-bold text-accent backdrop-blur-sm">
            {comingText(movie.release_date)}
          </div>
        )}

        <div className="text-base text-ink-soft">
          {['Movie', movie.year, runtimeText(movie.runtime_min)].filter(Boolean).join(' • ')}
        </div>
        <h1 className="m-0 mt-2 text-[clamp(40px,5vw,68px)] font-extrabold leading-[0.97] tracking-[-0.035em]">
          {movie.title}
        </h1>
        {movie.tagline && <div className="mt-3 text-base italic text-ink-soft">{movie.tagline}</div>}

        <div className="mt-6 flex flex-wrap gap-x-10 gap-y-4">
          <InfoItem label="Directed By">
            {movie.director &&
              (movie.director_id ? (
                <Link
                  to={`/person/${movie.director_id}`}
                  onClick={(e) => {
                    if (!gate('see full details about the cast and crew')) e.preventDefault()
                  }}
                  className="hover:text-accent"
                >
                  {movie.director}
                </Link>
              ) : (
                movie.director
              ))}
          </InfoItem>
          <InfoItem label="Release Date">
            {movie.release_date ? formatDate(movie.release_date) : notReleased ? 'Not announced' : null}
          </InfoItem>
          <InfoItem label="Country">{movie.countries?.slice(0, 2).join(', ')}</InfoItem>
          <InfoItem label="Language">{movie.language}</InfoItem>
          <InfoItem label="Age Rating">{movie.age_rating}</InfoItem>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          {notReleased ? (
            <button
              type="button"
              onClick={toggleInterest}
              disabled={interestBusy}
              aria-pressed={interested}
              className={`h-[52px] cursor-pointer rounded-full px-8 text-base font-bold disabled:opacity-60 ${
                interested ? 'border border-accent bg-bg/50 text-accent' : 'border-0 bg-accent text-accent-ink'
              }`}
            >
              {interested ? '✓ Interested' : 'Interested'}
            </button>
          ) : (
            <>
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
                className={`${secondaryButton} ${onWatchlist ? 'border-accent text-accent' : 'border-ink/35 text-ink'}`}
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
            </>
          )}
          {movie.trailer_key && (
            <button
              type="button"
              onClick={() => setTrailerOpen(true)}
              className={`${secondaryButton} border-ink/35 text-ink`}
            >
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                <path d="M8 5.5v13a1 1 0 0 0 1.5.86l11-6.5a1 1 0 0 0 0-1.72l-11-6.5A1 1 0 0 0 8 5.5z" />
              </svg>
              Trailer
            </button>
          )}
          <button type="button" onClick={openLists} className={`${secondaryButton} border-ink/35 text-ink`}>
            <svg
              aria-hidden="true"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            >
              <path d="M4 6h12M4 12h12M4 18h8M19 15v6M16 18h6" />
            </svg>
            Add to list
          </button>
        </div>

        {notReleased && (
          <div className="mt-4 inline-flex items-center gap-2 text-[15px] font-semibold text-ink">
            <span className="text-accent">♥</span>
            {interestCount} {interestCount === 1 ? 'member is' : 'members are'} interested
          </div>
        )}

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

      <aside
        aria-label="Ratings"
        className="min-w-0 max-w-[360px] flex-1 basis-[300px] rounded-[20px] border border-line bg-surface/80 p-6 backdrop-blur-md"
      >
        <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-accent">Ratings</div>

        {notReleased ? (
          <p className="mt-3 text-sm text-ink-soft">Ratings open once the film is released.</p>
        ) : community?.count > 0 ? (
          <>
            <div className="mt-3 flex items-baseline gap-3">
              <span className="text-5xl font-extrabold leading-none tracking-[-0.03em]">
                {community.average.toFixed(1)}
              </span>
              <span className="text-sm text-muted">
                average from {community.count} {community.count === 1 ? 'rating' : 'ratings'}
              </span>
            </div>
            <RatingBars distribution={community.distribution} />
          </>
        ) : (
          <p className="mt-3 text-sm text-ink-soft">No Reelix ratings yet. Be the first to rate this film.</p>
        )}

        {!notReleased && movie.imdb_rating != null && (
          <a
            href={`https://www.imdb.com/title/${movie.imdb_id}/`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 flex flex-wrap items-center gap-x-2 text-sm text-muted hover:text-accent"
          >
            <span className="font-bold text-ink">IMDb</span>
            <span className="text-accent">★</span>
            <span className="font-semibold text-ink">{movie.imdb_rating.toFixed(1)}</span>
            <span>/ 10</span>
            {movie.imdb_votes && <span>· {movie.imdb_votes} votes</span>}
          </a>
        )}

        {!notReleased && (
          <>
            <div className="mt-5 border-t border-line pt-4 text-sm text-ink-soft">Your rating</div>
            {community?.your_rating != null ? (
              <StarRating value={community.your_rating} className="mt-1.5 text-[26px]" />
            ) : (
              <>
                <div role="img" aria-label="Not rated yet" className="mt-1.5 text-[26px] tracking-[4px] text-line">
                  ★★★★★
                </div>
                {community?.you_logged && <div className="mt-1 text-xs text-muted">You logged this film without a rating.</div>}
              </>
            )}
          </>
        )}
      </aside>
    </div>
  )

  return (
    <>
      {/* On a film with a big picture, the navbar floats on top of it */}
      <SiteHeader overlay={hasHero} />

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
        <>
          {hasHero ? (
            // The first screen is the whole picture, with everything laid over the bottom of it
            <section className="relative flex min-h-[min(100svh,860px)] flex-col overflow-hidden bg-surface-2">
              <img
                src={movie.backdrop_url}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 h-full w-full object-cover object-top"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-[linear-gradient(0deg,#0B0A09_0%,rgba(11,10,9,0.88)_26%,rgba(11,10,9,0.35)_58%,rgba(11,10,9,0.25)_100%)]"
              />

              {/* The free space between the navbar and the poster row. The play button is centred here,
                  so nothing can cover it and it never overlaps the title. */}
              <div className="relative z-20 flex min-h-[300px] flex-1 items-center justify-center pt-[100px]">
                {movie.trailer_key && (
                  <button
                    type="button"
                    onClick={() => setTrailerOpen(true)}
                    aria-label={`Play ${movie.title} trailer`}
                    className="grid h-[80px] w-[80px] cursor-pointer place-items-center rounded-full border-0 bg-black/55 text-white backdrop-blur-sm transition hover:scale-105 hover:bg-black/70"
                  >
                    <svg aria-hidden="true" width="30" height="30" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M8 5.5v13a1 1 0 0 0 1.5.86l11-6.5a1 1 0 0 0 0-1.72l-11-6.5A1 1 0 0 0 8 5.5z" />
                    </svg>
                  </button>
                )}
              </div>

              {topRow}
            </section>
          ) : (
            topRow
          )}

          {/* Genres and the story, just under the first screen */}
          {(movie.genres?.length > 0 || movie.overview || notReleased) && (
            <div className="gutter pb-14 pt-2">
              {movie.genres?.length > 0 && (
                <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
                  {movie.genres.map((g) => (
                    <li key={g} className="inline-flex h-8 items-center rounded-full border border-ink/30 px-3.5 text-[13px] font-medium">
                      {g}
                    </li>
                  ))}
                </ul>
              )}

              {movie.overview && (
                <p className="m-0 mt-5 max-w-[760px] text-[18px] leading-[1.65] text-ink-soft">{movie.overview}</p>
              )}

              {notReleased && (
                <p className="mt-5 max-w-[560px] text-[15px] text-ink-soft">
                  This film isn’t out yet. Press <strong className="text-ink">Interested</strong> to keep it on your{' '}
                  <Link to="/interested" className="font-semibold text-accent underline">
                    Coming soon
                  </Link>{' '}
                  list. It leaves the list once it’s released.
                </p>
              )}
            </div>
          )}

          <main className="gutter flex flex-col gap-[72px] pb-20">
            {!notReleased && movie.watch && <WhereToWatch key={movie.id} watch={movie.watch} title={movie.title} />}

            {crew.length > 0 && (
              <section aria-labelledby="crew-h">
                <SectionHeading label="Crew" id="crew-h">
                  Crew
                </SectionHeading>
                <ul className="m-0 mt-7 flex list-none flex-wrap gap-8 p-0">
                  {crew.map((person) => (
                    <CastCard key={`${person.id}-${person.job}`} person={person} gate={gate} big />
                  ))}
                </ul>
              </section>
            )}

            {movie.cast?.length > 0 && (
              <section aria-labelledby="cast-h">
                <SectionHeading label="Cast" id="cast-h">
                  Cast
                </SectionHeading>
                <ul className="m-0 mt-7 flex list-none gap-6 overflow-x-auto p-0 pb-3.5">
                  {movie.cast.map((person) => (
                    <CastCard key={person.id} person={person} gate={gate} />
                  ))}
                </ul>
              </section>
            )}

            {!notReleased && (
              <section aria-labelledby="reviews-h">
                <SectionHeading label="Reviews" id="reviews-h">
                  Popular reviews
                </SectionHeading>
                {visitor ? (
                  <LockedReviews count={community?.reviews?.length ?? 0} gate={gate} />
                ) : community?.reviews.length > 0 ? (
                  <div className="mt-7 grid grid-cols-[repeat(auto-fit,minmax(300px,1fr))] items-start gap-5">
                    {community.reviews.map((review) => (
                      <ReviewCard key={review.id} review={review} me={user?.username} onEdit={setEditing} gate={gate} />
                    ))}
                  </div>
                ) : (
                  <p className="mt-6 text-lg text-ink-soft">
                    {community ? 'No reviews yet. Log this film and be the first to write one.' : ' '}
                  </p>
                )}
              </section>
            )}
          </main>

          {/* The trailer popup */}
          {movie.trailer_key && (
            <TrailerDialog
              youtubeKey={movie.trailer_key}
              title={movie.title}
              open={trailerOpen}
              onClose={() => setTrailerOpen(false)}
            />
          )}

          {/* New entry */}
          <LogFilmDialog
            movie={movie}
            open={logOpen}
            onClose={() => setLogOpen(false)}
            onSaved={() => {
              setLogOpen(false)
              setJustLogged(true)
              setVersion((v) => v + 1)
            }}
          />

          {/* Editing one of your own reviews */}
          {editing && (
            <LogFilmDialog
              open
              movie={movie}
              entry={editing}
              onClose={() => setEditing(null)}
              onSaved={() => {
                setEditing(null)
                setVersion((v) => v + 1)
              }}
            />
          )}

          {/* Add this film to one of your lists */}
          <AddToListDialog movie={movie} open={listOpen} onClose={() => setListOpen(false)} />
        </>
      )}

      {/* The "join Reelix" popup, shown to visitors who aren't signed in */}
      {authDialog}

      <SiteFooter />
    </>
  )
}