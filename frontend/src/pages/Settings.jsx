import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import SiteHeader from '../components/layout/SiteHeader.jsx'
import { useAuth } from '../auth/AuthContext.jsx'

const field = 'mt-2 w-full rounded-xl border border-line-strong bg-surface-2 px-4 text-ink placeholder:text-muted'

function SettingsForm() {
  const { user, authApi, updateUser } = useAuth()
  const [displayName, setDisplayName] = useState(user.display_name ?? '')
  const [bio, setBio] = useState(user.bio ?? '')
  const [isPrivate, setIsPrivate] = useState(user.is_private)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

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
    <form onSubmit={submit} className="mt-10 max-w-[560px]">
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