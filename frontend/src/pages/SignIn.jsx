import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'
import AuthLayout from '../components/auth/AuthLayout.jsx'
import GoogleButton from '../components/auth/GoogleButton.jsx'
import TextField from '../components/auth/TextField.jsx'
import PasswordField from '../components/auth/PasswordField.jsx'

const glow = 'radial-gradient(70% 80% at 55% 45%, #E8541E 0%, #8A2C13 36%, #2a0f08 66%, #0B0A09 100%)'

export default function SignIn() {
  const { signIn, signInWithGoogle } = useAuth()
  const navigate = useNavigate()

  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    document.title = 'Sign in | Reelix'
  }, [])

  async function submit(e) {
    e.preventDefault()
    const next = {}
    if (!identifier.trim()) next.identifier = 'Enter your email or username.'
    if (!password) next.password = 'Enter your password.'
    setErrors(next)
    if (Object.keys(next).length > 0) return

    setSubmitting(true)
    try {
      await signIn(identifier.trim(), password)
      navigate('/')
    } catch (err) {
      setErrors({ form: err.message })
    } finally {
      setSubmitting(false)
    }
  }

  async function google(credential) {
    setErrors({})
    setSubmitting(true)
    try {
      await signInWithGoogle(credential)
      navigate('/')
    } catch (err) {
      setErrors({ form: err.message })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      glow={glow}
      caption={
        <>
          Find films.
          <br />
          Track stories.
          <br />
          <span className="text-accent">Love cinema.</span>
        </>
      }
    >
      <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-accent">Welcome back</div>
      <h1 className="m-0 mt-3.5 text-[clamp(36px,4.4vw,48px)] font-extrabold leading-none tracking-[-0.03em]">
        Sign in to Reelix
      </h1>
      <p className="mt-3.5 text-base text-ink-soft">Pick up your diary where you left it.</p>

      <form onSubmit={submit} noValidate className="mt-8 flex flex-col gap-5">
        <TextField
          id="si-identifier"
          label="Email or username"
          type="text"
          autoComplete="username"
          placeholder="you@example.com"
          value={identifier}
          onChange={(e) => setIdentifier(e.target.value)}
          error={errors.identifier}
        />
        <PasswordField
          id="si-password"
          label="Password"
          autoComplete="current-password"
          placeholder="Enter your password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
          labelAside={
            <Link to="/reset-password" className="text-sm text-ink-soft hover:text-accent">
              Forgot password?
            </Link>
          }
        />

        {errors.form && (
          <div role="alert" className="rounded-xl border border-danger px-4 py-3 text-sm text-danger">
            {errors.form}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="h-[52px] cursor-pointer rounded-full border-0 bg-accent text-base font-bold text-accent-ink disabled:cursor-wait disabled:opacity-60"
        >
          {submitting ? 'Signing in…' : 'Sign in'}
        </button>
      </form>

      <div className="mt-6 flex items-center gap-4 text-sm text-muted">
        <span className="h-px flex-1 bg-line" />
        or
        <span className="h-px flex-1 bg-line" />
      </div>
      <div className="mt-6">
        <GoogleButton onCredential={google} onError={(message) => setErrors({ form: message })} />
      </div>

      <p className="mt-7 text-[15px] text-ink-soft">
        New to Reelix?{' '}
        <Link to="/signup" className="font-semibold text-accent">
          Create an account
        </Link>
      </p>
    </AuthLayout>
  )
}