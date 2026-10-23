import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import SiteHeader from '../components/layout/SiteHeader.jsx'
import StarRating from '../components/ui/StarRating.jsx'
import { useAuth } from '../auth/AuthContext.jsx'
import { avatarSrc } from '../lib/avatar.js'
import { useApi } from '../lib/useApi.js'

const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const MAX_PHOTO = 5 * 1024 * 1024

function Stat({ label, value }) {
  return (
    <div className="rounded-[20px] border border-line bg-surface p-6">
      <div className="text-[44px] font-extrabold leading-none tracking-[-0.03em]">{value}</div>
      <div className="mt-2 text-sm text-muted">{label}</div>
    </div>
  )
}

function RecentCard({ entry }) {
  return (
    <li>
      <Link
        to={`/movie/${entry.tmdb_id}`}
        aria-label={entry.title}
        className="block aspect-[2/3] overflow-hidden rounded-2xl border border-line bg-surface-2"
      >
        {entry.poster_url && <img src={entry.poster_url} alt="" loading="lazy" className="h-full w-full object-cover" />}
      </Link>
      <h3 className="m-0 mt-3 text-[16px] font-semibold leading-snug">
        <Link to={`/movie/${entry.tmdb_id}`} className="hover:text-accent">
          {entry.title}
        </Link>
      </h3>
      <div className="mt-1 flex items-center justify-between gap-2 text-sm text-muted">
        <span>{entry.year}</span>
        {entry.rating != null && <StarRating value={entry.rating} />}
      </div>
    </li>
  )
}

function PageMessage({ title, children }) {
  return (
    <div className="mt-12" role="alert">
      <h1 className="m-0 text-4xl font-extrabold tracking-[-0.03em]">{title}</h1>
      <p className="mt-3 text-lg text-ink-soft">{children}</p>
      <Link to="/" className="mt-6 inline-flex h-12 items-center rounded-full bg-accent px-7 font-bold text-accent-ink">
        Back to home
      </Link>
    </div>
  )
}

// The round picture: the member's photo, or their first letter if they have none.
function AvatarCircle({ profile }) {
  const src = avatarSrc(profile.avatar_url)
  return (
    <div className="grid h-24 w-24 flex-none place-items-center overflow-hidden rounded-full border border-line-strong bg-surface-2 text-4xl font-extrabold text-accent">
      {src ? <img src={src} alt="" className="h-full w-full object-cover" /> : profile.username[0].toUpperCase()}
    </div>
  )
}

// On your own profile: the picture, with Change photo and Remove under it.
function AvatarEditor({ profile, onChange }) {
  const { authApi, updateUser } = useAuth()
  const input = useRef(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function send(request) {
    setBusy(true)
    setError('')
    try {
      const me = await request()
      updateUser(me) // so the rest of the site sees the new photo
      onChange(me.avatar_url)
    } catch (err) {
      setError(err.status === 401 ? 'Your session ended. Please sign in again.' : err.message)
    } finally {
      setBusy(false)
    }
  }

  function pick(e) {
    const file = e.target.files?.[0]
    e.target.value = '' // so choosing the same file again still works
    if (!file) return
    if (!PHOTO_TYPES.includes(file.type)) {
      setError('Please choose a JPEG, PNG or WebP photo.')
      return
    }
    if (file.size > MAX_PHOTO) {
      setError('That photo is too big. Please use one under 5 MB.')
      return
    }
    const form = new FormData()
    form.append('file', file)
    send(() => authApi('/me/avatar', { method: 'POST', body: form }))
  }

  return (
    <div className="flex w-24 flex-none flex-col items-center gap-2">
      <button
        type="button"
        onClick={() => input.current?.click()}
        disabled={busy}
        aria-label="Change your photo"
        className="cursor-pointer rounded-full border-0 bg-transparent p-0 disabled:opacity-60"
      >
        <AvatarCircle profile={profile} />
      </button>
      <input ref={input} type="file" accept={PHOTO_TYPES.join(',')} onChange={pick} className="sr-only" tabIndex={-1} />

      <button
        type="button"
        onClick={() => input.current?.click()}
        disabled={busy}
        className="cursor-pointer border-0 bg-transparent p-0 text-[13px] font-semibold text-accent hover:underline disabled:opacity-60"
      >
        {busy ? 'Saving…' : profile.avatar_url ? 'Change photo' : 'Add photo'}
      </button>
      {profile.avatar_url && !busy && (
        <button
          type="button"
          onClick={() => send(() => authApi('/me/avatar', { method: 'DELETE' }))}
          className="cursor-pointer border-0 bg-transparent p-0 text-[12px] text-muted hover:text-danger"
        >
          Remove
        </button>
      )}
      {error && (
        <p role="alert" className="m-0 w-40 text-center text-[12px] text-danger">
          {error}
        </p>
      )}
    </div>
  )
}

// Follow / Following. The button changes at once, and goes back if the server says no.
function FollowButton({ profile, onChange }) {
  const { user, authApi } = useAuth()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function toggle() {
    if (!user) {
      navigate('/signin')
      return
    }
    if (busy) return
    setBusy(true)
    setError('')
    try {
      const result = await authApi(`/users/${encodeURIComponent(profile.username)}/follow`, {
        method: profile.i_follow ? 'DELETE' : 'PUT',
      })
      onChange(result)
    } catch (err) {
      setError(err.status === 401 ? 'Your session ended. Please sign in again.' : err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={toggle}
        disabled={busy}
        aria-pressed={profile.i_follow}
        className={`h-11 cursor-pointer rounded-full px-6 text-[15px] font-bold disabled:opacity-60 ${
          profile.i_follow
            ? 'border border-accent bg-transparent text-accent'
            : 'border-0 bg-accent text-accent-ink'
        }`}
      >
        {profile.i_follow ? 'Following' : 'Follow'}
      </button>
      {error && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  )
}

export default function Profile() {
  const { username } = useParams()
  const { loading: authLoading } = useAuth()
  // Wait until we know whether you're signed in, so your own private profile isn't treated as a stranger's.
  const { data, error, loading } = useApi(authLoading ? null : `/users/${encodeURIComponent(username)}`, { auth: true })

  // Follow and photo changes show on the page at once. "changes" holds the newest values.
  const [changes, setChanges] = useState(null)
  useEffect(() => {
    setChanges(null)
  }, [username, data])
  const change = (next) => setChanges((c) => ({ ...(c ?? {}), ...next }))

  const profile = data ? { ...data, ...(changes ?? {}) } : null

  useEffect(() => {
    document.title = profile ? `${profile.display_name || profile.username} | Reelix` : 'Reelix'
  }, [profile?.username, profile?.display_name])

  const busy = authLoading || loading
  const name = profile?.display_name || profile?.username || ''
  const joined = profile
    ? new Date(profile.joined).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
    : ''

  return (
    <>
      <SiteHeader />

      <main className="gutter mx-auto max-w-[1100px] pb-20 pt-12 box-content">
        {busy && (
          <div aria-hidden="true" className="flex items-center gap-6">
            <div className="h-24 w-24 animate-pulse rounded-full bg-surface-2" />
            <div>
              <div className="h-9 w-64 animate-pulse rounded bg-surface-2" />
              <div className="mt-3 h-4 w-40 animate-pulse rounded bg-surface-2" />
            </div>
          </div>
        )}

        {!busy && error && (
          <PageMessage title={error.status === 404 ? 'Member not found.' : 'Something went wrong.'}>
            {error.message}
          </PageMessage>
        )}

        {!busy && profile && (
          <>
            <header className="flex flex-wrap items-center gap-6">
              {profile.is_you ? (
                <AvatarEditor profile={profile} onChange={(avatar_url) => change({ avatar_url })} />
              ) : (
                <AvatarCircle profile={profile} />
              )}
              <div className="min-w-0 flex-1">
                <h1 className="m-0 text-[clamp(32px,5vw,52px)] font-extrabold leading-[1.02] tracking-[-0.03em]">{name}</h1>
                <div className="mt-2 text-[15px] text-muted">
                  {profile.username} · Joined {joined}
                  {profile.is_you && <span className="ml-3 rounded-full border border-line-strong px-2.5 py-0.5 text-xs">You</span>}
                </div>
                {profile.followers != null && (
                  <div className="mt-2 text-[15px] text-ink-soft">
                    <span className="font-semibold text-ink">{profile.followers}</span>{' '}
                    {profile.followers === 1 ? 'follower' : 'followers'} ·{' '}
                    <span className="font-semibold text-ink">{profile.following}</span> following
                  </div>
                )}
              </div>
              {!profile.is_you && !profile.is_private && (
                <FollowButton
                  profile={profile}
                  onChange={(result) => change({ followers: result.followers, i_follow: result.i_follow })}
                />
              )}
            </header>

            {profile.bio && <p className="m-0 mt-6 max-w-[640px] text-[17px] leading-[1.6] text-ink-soft">{profile.bio}</p>}

            {profile.is_private && !profile.stats && (
              <p className="mt-10 rounded-[20px] border border-line bg-surface p-6 text-lg text-ink-soft">
                This profile is private.
              </p>
            )}

            {profile.stats && (
              <section aria-label="Stats" className="mt-10 grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4">
                <Stat label="Films logged" value={profile.stats.films} />
                <Stat label="Average rating" value={profile.stats.average_rating ?? '–'} />
                <Stat label="Films this year" value={profile.stats.this_year} />
              </section>
            )}

            {profile.recent && (
              <section aria-labelledby="recent-h" className="mt-14">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-accent">Recent activity</div>
                    <h2 id="recent-h" className="m-0 mt-2.5 text-[32px] font-extrabold leading-[1.05] tracking-[-0.025em]">
                      Recently watched
                    </h2>
                  </div>
                  {profile.is_you && (
                    <Link to="/diary" className="font-semibold hover:text-accent">
                      Open full diary
                    </Link>
                  )}
                </div>

                {profile.recent.length > 0 ? (
                  <ul className="m-0 mt-8 grid list-none grid-cols-[repeat(auto-fill,minmax(160px,1fr))] gap-x-5 gap-y-8 p-0">
                    {profile.recent.map((entry) => (
                      <RecentCard key={entry.id} entry={entry} />
                    ))}
                  </ul>
                ) : (
                  <div className="mt-8">
                    <p className="text-lg text-ink-soft">
                      {profile.is_you ? 'You haven’t logged any films yet.' : 'No films logged yet.'}
                    </p>
                    {profile.is_you && (
                      <Link to="/search" className="mt-4 inline-flex h-12 items-center rounded-full bg-accent px-7 font-bold text-accent-ink">
                        Find a film to log
                      </Link>
                    )}
                  </div>
                )}
              </section>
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