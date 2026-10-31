import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import SiteHeader from '../components/layout/SiteHeader.jsx'
import { useAuth } from '../auth/AuthContext.jsx'

const field = 'mt-2 w-full rounded-xl border border-line-strong bg-surface-2 px-4 text-ink placeholder:text-muted'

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

// This browser's own refresh token. The server uses it only to tell which entry is "this device".
function myRefreshToken() {
  try {
    return localStorage.getItem('reelix_refresh')
  } catch {
    return null
  }
}

// Every device you are signed in on, with a button to sign any of them out.
function SessionsPanel() {
  const { authApi } = useAuth()
  const [sessions, setSessions] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    try {
      const data = await authApi('/auth/sessions', { method: 'POST', body: { refresh_token: myRefreshToken() } })
      setSessions(data)
      setError('')
    } catch (err) {
      setError(err.status === 401 ? 'Your session ended. Please sign in again.' : err.message)
    }
  }, [authApi])

  useEffect(() => {
    load()
  }, [load])

  async function endOne(id) {
    if (busy) return
    setBusy(true)
    try {
      await authApi(`/auth/sessions/${id}/revoke`, { method: 'POST' })
      await load()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function endOthers() {
    if (busy) return
    setBusy(true)
    try {
      await authApi('/auth/sessions/revoke-others', { method: 'POST', body: { refresh_token: myRefreshToken() } })
      await load()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const others = (sessions ?? []).filter((s) => !s.current)

  return (
    <section aria-labelledby="sessions-h" className="mt-14">
      <h2 id="sessions-h" className="m-0 text-lg font-bold">
        Where you’re signed in
      </h2>
      <p className="m-0 mt-2 text-sm leading-relaxed text-ink-soft">
        If you see a device you don’t know, sign it out and change your password.
      </p>

      {error && (
        <p role="alert" className="mt-4 text-sm text-danger">
          {error}
        </p>
      )}

      {!sessions && !error && <p className="mt-5 text-sm text-muted">Loading…</p>}

      {sessions && (
        <ul className="m-0 mt-5 flex list-none flex-col gap-3 p-0">
          {sessions.map((s) => (
            <li
              key={s.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface px-5 py-4"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[15px] font-semibold">{s.device}</span>
                  {s.current && (
                    <span className="rounded-full bg-accent px-2.5 py-0.5 text-[11px] font-bold text-accent-ink">
                      This device
                    </span>
                  )}
                </div>
                <div className="mt-0.5 text-sm text-muted">Active {timeAgo(s.last_active)}</div>
              </div>
              {!s.current && (
                <button
                  type="button"
                  onClick={() => endOne(s.id)}
                  disabled={busy}
                  className="h-10 cursor-pointer rounded-full border border-line-strong bg-transparent px-5 text-sm font-semibold text-ink-soft hover:text-accent disabled:opacity-60"
                >
                  Sign out
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {others.length > 0 && (
        <button
          type="button"
          onClick={endOthers}
          disabled={busy}
          className="mt-5 h-12 cursor-pointer rounded-full border border-line-strong bg-transparent px-6 font-semibold text-ink hover:text-accent disabled:opacity-60"
        >
          Sign out everywhere else
        </button>
      )}
    </section>
  )
}

// The "are you sure?" popup. The member must type their own username before the button works.
function DeleteAccountDialog({ open, onClose, username }) {
  const { authApi, signOut } = useAuth()
  const navigate = useNavigate()
  const ref = useRef(null)
  const [typed, setTyped] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) {
      setTyped('')
      setError('')
      d.showModal()
    }
    if (!open && d.open) d.close()
  }, [open])

  const matches = typed.trim().toLowerCase() === username.toLowerCase()

  async function remove(e) {
    e.preventDefault()
    if (!matches || busy) return
    setBusy(true)
    setError('')
    try {
      await authApi('/auth/delete-account', { method: 'POST', body: { confirm: typed.trim() } })
      try {
        await signOut()
      } catch {
        // The account is already gone. Signing out only clears this browser.
      }
      navigate('/')
    } catch (err) {
      setError(err.status === 401 ? 'Your session ended. Please sign in again.' : err.message)
      setBusy(false)
    }
  }

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current && !busy) ref.current.close()
      }}
      aria-labelledby="delete-h"
      className="m-auto w-[min(480px,92vw)] rounded-[20px] border border-line-strong bg-surface p-7 text-ink backdrop:bg-black/70"
    >
      <form onSubmit={remove}>
        <h2 id="delete-h" className="m-0 text-2xl font-extrabold tracking-[-0.02em]">
          Delete your account?
        </h2>
        <p className="m-0 mt-3 text-[15px] leading-relaxed text-ink-soft">
          This removes your profile, diary, reviews, lists, watchlist and follows. It can’t be undone.
        </p>

        <label htmlFor="delete-confirm" className="mt-6 block text-sm font-semibold">
          Type <span className="text-accent">{username}</span> to confirm
        </label>
        <input
          id="delete-confirm"
          type="text"
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          className={`${field} h-12`}
        />

        {error && (
          <p role="alert" className="mt-4 text-sm text-danger">
            {error}
          </p>
        )}

        <div className="mt-7 flex flex-wrap justify-end gap-3">
          <button
            type="button"
            onClick={() => ref.current.close()}
            disabled={busy}
            className="h-12 cursor-pointer rounded-full border border-line-strong bg-transparent px-6 font-semibold text-ink hover:text-accent disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!matches || busy}
            className="h-12 cursor-pointer rounded-full border-0 bg-danger px-6 font-bold text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            {busy ? 'Deleting…' : 'Delete my account'}
          </button>
        </div>
      </form>
    </dialog>
  )
}

function SettingsForm() {
  const { user, authApi, updateUser } = useAuth()
  const [displayName, setDisplayName] = useState(user.display_name ?? '')
  const [bio, setBio] = useState(user.bio ?? '')
  const [isPrivate, setIsPrivate] = useState(user.is_private)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [deleteOpen, setDeleteOpen] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setSaving(true)
    setMessage('')
    setError('')
    try {
      const saved = await authApi('/me', {
        method: 'PATCH',
        body: { display_name: displayName, bio, is_private: isPrivate },
      })
      updateUser(saved)
      setMessage('Saved.')
    } catch (err) {
      setError(err.status === 401 ? 'Your session ended. Please sign in again.' : err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mt-10 max-w-[560px]">
      <form onSubmit={submit}>
        <div className="rounded-[20px] border border-line bg-surface p-6">
          <div className="text-sm text-muted">Username</div>
          <div className="mt-1 text-lg font-semibold">@{user.username}</div>
          <div className="mt-4 text-sm text-muted">Email</div>
          <div className="mt-1 text-lg">{user.email}</div>
        </div>

        <label htmlFor="display-name" className="mt-8 block text-sm font-semibold">
          Display name
        </label>
        <input
          id="display-name"
          type="text"
          value={displayName}
          maxLength={50}
          onChange={(e) => setDisplayName(e.target.value)}
          placeholder={user.username}
          className={`${field} h-12`}
        />

        <label htmlFor="bio" className="mt-6 block text-sm font-semibold">
          Bio
        </label>
        <textarea
          id="bio"
          value={bio}
          maxLength={300}
          rows={4}
          onChange={(e) => setBio(e.target.value)}
          placeholder="Tell people what you love to watch."
          className={`${field} resize-y p-4`}
        />
        <div className="mt-1 text-right text-xs text-muted">{bio.length} / 300</div>

        <label className="mt-6 flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            checked={isPrivate}
            onChange={(e) => setIsPrivate(e.target.checked)}
            className="mt-1 h-5 w-5 accent-[#D6F24A]"
          />
          <span>
            <span className="block text-[15px] font-semibold">Private profile</span>
            <span className="block text-sm text-muted">Only you can see your stats and diary. Your name and bio stay visible.</span>
          </span>
        </label>

        {error && (
          <p role="alert" className="mt-6 text-sm text-danger">
            {error}
          </p>
        )}
        {message && (
          <p role="status" className="mt-6 text-sm text-accent">
            {message}
          </p>
        )}

        <div className="mt-8 flex flex-wrap items-center gap-4">
          <button
            type="submit"
            disabled={saving}
            className="h-12 cursor-pointer rounded-full border-0 bg-accent px-8 font-bold text-accent-ink disabled:opacity-60"
          >
            {saving ? 'Saving…' : 'Save changes'}
          </button>
          <Link to={`/u/${user.username}`} className="font-semibold hover:text-accent">
            View my profile
          </Link>
        </div>
      </form>

      <SessionsPanel />

      <section aria-labelledby="danger-h" className="mt-14 rounded-[20px] border border-danger/50 p-6">
        <h2 id="danger-h" className="m-0 text-lg font-bold">
          Delete account
        </h2>
        <p className="m-0 mt-2 text-sm leading-relaxed text-ink-soft">
          Permanently remove your profile, diary, reviews, lists and follows. This can’t be undone.
        </p>
        <button
          type="button"
          onClick={() => setDeleteOpen(true)}
          className="mt-5 h-12 cursor-pointer rounded-full border border-danger bg-transparent px-6 font-semibold text-danger hover:bg-danger hover:text-white"
        >
          Delete my account
        </button>
      </section>

      <DeleteAccountDialog open={deleteOpen} onClose={() => setDeleteOpen(false)} username={user.username} />
    </div>
  )
}

export default function Settings() {
  const { user, loading } = useAuth()

  useEffect(() => {
    document.title = 'Settings | Reelix'
  }, [])

  return (
    <>
      <SiteHeader />

      <main className="gutter mx-auto max-w-[1100px] pb-20 pt-12 box-content">
        <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-accent">Settings</div>
        <h1 className="m-0 mt-2.5 text-[clamp(36px,5vw,56px)] font-extrabold leading-[1.02] tracking-[-0.03em]">
          Your profile.
        </h1>

        {!loading && !user && (
          <div className="mt-10">
            <p className="text-lg text-ink-soft">Sign in to change your settings.</p>
            <Link to="/signin" className="mt-4 inline-flex h-12 items-center rounded-full bg-accent px-7 font-bold text-accent-ink">
              Sign in
            </Link>
          </div>
        )}

        {user && <SettingsForm />}
      </main>
    </>
  )
}