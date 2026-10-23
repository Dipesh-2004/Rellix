import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import SiteHeader from '../components/layout/SiteHeader.jsx'
import SiteFooter from '../components/layout/SiteFooter.jsx'
import StarRating from '../components/ui/StarRating.jsx'
import ReportButton from '../components/ui/ReportButton.jsx'
import { useAuth } from '../auth/AuthContext.jsx'
import { useApi } from '../lib/useApi.js'

function formatDate(iso) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

const likeCount = (n) => `${n} ${n === 1 ? 'like' : 'likes'}`

// The Like button. The heart changes at once, and goes back if the server says no.
function LikeButton({ review, isOwn }) {
  const { user, authApi } = useAuth()
  const navigate = useNavigate()
  const [state, setState] = useState({ likes: review.likes, liked: review.liked })
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    setState({ likes: review.likes, liked: review.liked })
  }, [review.likes, review.liked])

  // You can't like your own review, so you just see the count.
  if (isOwn) return <div className="text-sm text-muted">{likeCount(state.likes)}</div>

  async function toggle() {
    if (!user) {
      navigate('/signin')
      return
    }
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
    <div className="flex items-center gap-3">
      <button
        type="button"
        onClick={toggle}
        aria-pressed={state.liked}
        className={`inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border bg-transparent px-4 text-sm font-semibold ${
          state.liked ? 'border-accent text-accent' : 'border-line text-ink-soft hover:text-accent'
        }`}
      >
        <svg
          aria-hidden="true"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill={state.liked ? 'currentColor' : 'none'}
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
        >
          <path d="M12 21s-7.5-4.6-9.5-9.2C1.1 8.5 3 5 6.4 5c2 0 3.6 1.1 5.6 3.2C14 6.1 15.6 5 17.6 5 21 5 22.9 8.5 21.5 11.8 19.5 16.4 12 21 12 21z" />
        </svg>
        {state.liked ? 'Liked' : 'Like'}
      </button>
      <span className="text-sm text-muted">{likeCount(state.likes)}</span>
    </div>
  )
}

function ReviewTile({ review, me }) {
  const name = review.display_name || review.username
  const isOwn = me === review.username
  return (
    <article className="flex gap-5 rounded-[20px] border border-line bg-surface p-5">
      <Link
        to={`/movie/${review.tmdb_id}`}
        className="block aspect-[2/3] w-[96px] flex-none self-start overflow-hidden rounded-lg border border-line bg-surface-2"
      >
        {review.poster_url && (
          <img src={review.poster_url} alt={`${review.title} poster`} loading="lazy" className="h-full w-full object-cover" />
        )}
      </Link>

      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div>
          <Link to={`/movie/${review.tmdb_id}`} className="text-[18px] font-bold leading-tight hover:text-accent">
            {review.title}
          </Link>
          {review.year && <span className="ml-2 text-sm text-muted">{review.year}</span>}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-sm text-muted">
          <Link to={`/u/${review.username}`} className="font-semibold text-ink-soft hover:text-accent">
            {name}
          </Link>
          {review.rating != null && <StarRating value={review.rating} className="text-sm" />}
          <span>{formatDate(review.watched_on)}</span>
        </div>

        <p className="m-0 line-clamp-4 whitespace-pre-line text-[15px] leading-[1.55] text-ink-soft">{review.review}</p>

        <div className="mt-auto flex flex-wrap items-center justify-between gap-3">
          <LikeButton review={review} isOwn={isOwn} />
          {!isOwn && <ReportButton entryId={review.id} />}
        </div>
      </div>
    </article>
  )
}

function MemberCard({ member }) {
  const name = member.display_name || member.username
  return (
    <li>
      <Link
        to={`/u/${member.username}`}
        className="flex items-center gap-4 rounded-[20px] border border-line bg-surface p-4 hover:border-accent"
      >
        <div className="grid h-12 w-12 flex-none place-items-center rounded-full border border-line-strong bg-surface-2 text-lg font-bold text-accent">
          {member.username[0].toUpperCase()}
        </div>
        <div className="min-w-0">
          <div className="truncate font-semibold">{name}</div>
          <div className="text-sm text-muted">
            {member.films} {member.films === 1 ? 'film' : 'films'} logged
          </div>
        </div>
      </Link>
    </li>
  )
}

function TileSkeleton() {
  return <div aria-hidden="true" className="h-[200px] animate-pulse rounded-[20px] bg-surface-2" />
}

function Tab({ active, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`h-10 cursor-pointer rounded-full border px-5 text-sm font-semibold ${
        active ? 'border-accent bg-accent text-accent-ink' : 'border-line-strong bg-transparent text-ink-soft hover:text-accent'
      }`}
    >
      {children}
    </button>
  )
}

export default function Community() {
  const { user, loading: authLoading } = useAuth()
  const [onlyFollowing, setOnlyFollowing] = useState(false)

  // The extra ?u= only makes the address different for each member. The backend ignores it.
  const { data, error, loading } = useApi(
    authLoading ? null : `/community?following=${onlyFollowing && user ? 'true' : 'false'}&u=${user?.username ?? ''}`,
    { auth: true },
  )

  useEffect(() => {
    document.title = 'Community | Reelix'
  }, [])

  return (
    <>
      <SiteHeader />

      <main className="gutter mx-auto max-w-[1280px] pb-20 pt-12 box-content">
        <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-accent">Community</div>
        <h1 className="m-0 mt-2.5 text-[clamp(36px,5vw,56px)] font-extrabold leading-[1.02] tracking-[-0.03em]">
          What members are watching.
        </h1>
        <p className="mt-4 max-w-[560px] text-[17px] leading-[1.6] text-ink-soft">
          The newest reviews from members with a public profile, and the people logging the most films.
        </p>

        {error && (
          <p role="alert" className="mt-8 text-danger">
            Couldn’t load the community. {error.message}
          </p>
        )}

        <section aria-labelledby="reviews-h" className="mt-14">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 id="reviews-h" className="m-0 text-[28px] font-extrabold tracking-[-0.02em]">
              Recent reviews
            </h2>
            {user && (
              <div className="flex gap-2">
                <Tab active={!onlyFollowing} onClick={() => setOnlyFollowing(false)}>
                  Everyone
                </Tab>
                <Tab active={onlyFollowing} onClick={() => setOnlyFollowing(true)}>
                  Following
                </Tab>
              </div>
            )}
          </div>

          <div className="mt-8 grid grid-cols-[repeat(auto-fit,minmax(340px,1fr))] gap-5" aria-busy={loading}>
            {(loading || authLoading) && !data && Array.from({ length: 4 }, (_, i) => <TileSkeleton key={i} />)}
            {data?.reviews.map((review) => (
              <ReviewTile key={review.id} review={review} me={user?.username} />
            ))}
          </div>
          {data?.reviews.length === 0 && (
            <p className="mt-6 text-lg text-ink-soft">
              {onlyFollowing
                ? 'No reviews from the people you follow yet. Open a member’s profile and press Follow.'
                : 'No reviews yet. Log a film and write the first one.'}
            </p>
          )}
        </section>

        <section aria-labelledby="members-h" className="mt-16">
          <h2 id="members-h" className="m-0 text-[28px] font-extrabold tracking-[-0.02em]">
            Active members
          </h2>
          <ul className="m-0 mt-8 grid list-none grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-4 p-0">
            {data?.members.map((member) => (
              <MemberCard key={member.username} member={member} />
            ))}
          </ul>
          {data?.members.length === 0 && <p className="mt-6 text-lg text-ink-soft">No public members yet.</p>}
        </section>
      </main>

      <SiteFooter />
    </>
  )
}