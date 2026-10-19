import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'
import { api } from '../lib/api.js'
import TextField from '../components/auth/TextField.jsx'
import PasswordField from '../components/auth/PasswordField.jsx'

const submitClass =
  'h-[52px] cursor-pointer rounded-full border-0 bg-accent text-base font-bold text-accent-ink disabled:cursor-wait disabled:opacity-60'

// Screen 1: ask for a reset link by email.
function RequestLink() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  async function submit(e) {
    e.preventDefault()
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError('Enter a valid email address.')
      setSent(false)
      return
    }
    setError('')
    setSubmitting(true)
    try {
      await api('/auth/password/forgot', { method: 'POST', body: { email: email.trim() } })
      setSent(true)
    } catch (err) {
      setError(err.message)
      setSent(false)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <h2 className="m-0 text-[26px] font-extrabold tracking-[-0.02em]">Forgot your password?</h2>
      <p className="mt-2.5 text-[15px] text-ink-soft">
        Enter the email you signed up with. If it matches an account, we send a reset link that works for a short time.
      </p>

      <form onSubmit={submit} noValidate className="mt-6 flex flex-col gap-5">
        <TextField
          id="rp-email"
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          inputBg="bg-bg"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={error}
        />
        <button type="submit" disabled={submitting} className={submitClass}>
          {submitting ? 'Sending…' : 'Send reset link'}
        </button>
      </form>

      {sent && (
        <div role="status" className="mt-5 rounded-xl border border-line-strong px-4 py-3.5 text-sm text-ink-soft">
          If an account exists for that email, a reset link is on its way.
        </div>
      )}
    </>
  )
}

// Screen 2: opened from the email link. The token comes from the address bar.
function ChooseNewPassword({ token }) {
  const { resetPassword } = useAuth()
  const navigate = useNavigate()

  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [errors, setErrors] = useState({})
  const [expired, setExpired] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  async function submit(e) {
    e.preventDefault()
    const next = {}
    if (password.length < 8) next.password = 'Use at least 8 characters.'
    if (confirm !== password) next.confirm = 'The passwords do not match.'
    setErrors(next)
    if (Object.keys(next).length > 0) return

    setSubmitting(true)
    try {
      await resetPassword(token, password)
      navigate('/')
    } catch (err) {
      if (err.status === 400) setExpired(true)
      else setErrors({ form: err.message })
    } finally {
      setSubmitting(false)
    }
  }

  if (expired) {
    return (
      <>
        <h2 className="m-0 text-[26px] font-extrabold tracking-[-0.02em]">This link has expired</h2>
        <p className="mt-2.5 text-[15px] text-ink-soft">
          Reset links work once and only for a short time. Request a new one to continue.
        </p>
        <Link
          to="/reset-password"
          className="mt-6 inline-flex h-[52px] items-center rounded-full bg-accent px-8 text-base font-bold text-accent-ink"
        >
          Request a new link
        </Link>
      </>
    )
  }

  return (
    <>
      <h2 className="m-0 text-[26px] font-extrabold tracking-[-0.02em]">Choose a new password</h2>
      <p className="mt-2.5 text-[15px] text-ink-soft">Use at least 8 characters. You will be signed in after saving.</p>

      <form onSubmit={submit} noValidate className="mt-6 flex flex-col gap-5">
        <PasswordField
          id="rp-new"
          label="New password"
          autoComplete="new-password"
          placeholder="At least 8 characters"
          inputBg="bg-bg"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
        />
        <TextField
          id="rp-confirm"
          label="Confirm new password"
          type="password"
          autoComplete="new-password"
          placeholder="Repeat the password"
          inputBg="bg-bg"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          error={errors.confirm}
        />

        {errors.form && (
          <div role="alert" className="rounded-xl border border-danger px-4 py-3 text-sm text-danger">
            {errors.form}
          </div>
        )}

        <button type="submit" disabled={submitting} className={submitClass}>
          {submitting ? 'Saving…' : 'Save password'}
        </button>
      </form>
    </>
  )
}

export default function ResetPassword() {
  const [params] = useSearchParams()
  const token = params.get('token')

  useEffect(() => {
    document.title = 'Reset password | Reelix'
  }, [])

  return (
    <div className="flex min-h-screen flex-col px-[clamp(1rem,4vw,3.5rem)] pb-14 pt-7">
      <div className="flex items-center justify-between gap-4">
        <Link to="/" className="text-[32px] font-extrabold tracking-[-0.04em] text-accent">
          Reelix
        </Link>
        <Link to="/signin" className="text-sm font-medium text-ink-soft hover:text-accent">
          Back to sign in
        </Link>
      </div>

      <main className="mt-14">
        <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-accent">Account recovery</div>
        <h1 className="m-0 mt-3.5 text-[clamp(40px,5vw,64px)] font-extrabold leading-none tracking-[-0.035em]">
          Reset your password
        </h1>

        <div className="mt-10 max-w-[520px] rounded-[22px] border border-line bg-surface p-8">
          {token ? <ChooseNewPassword token={token} /> : <RequestLink />}
        </div>
      </main>
    </div>
  )
}