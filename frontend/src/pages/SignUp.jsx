import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'
import AuthLayout from '../components/auth/AuthLayout.jsx'
import GoogleButton from '../components/auth/GoogleButton.jsx'
import TextField from '../components/auth/TextField.jsx'
import PasswordField from '../components/auth/PasswordField.jsx'

const glow = 'radial-gradient(70% 80% at 45% 45%, #3FA5C9 0%, #0F4C66 38%, #07121a 70%, #0B0A09 100%)'

export default function SignUp() {
  const { signUp, signInWithGoogle } = useAuth()
  const navigate = useNavigate()

  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [agreed, setAgreed] = useState(false)
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    document.title = 'Create account | Reelix'
  }, [])

  function validate() {
    const next = {}
    if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) {
      next.username = 'Use 3 to 20 letters, numbers or underscores.'
    }
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      next.email = 'Enter a valid email address.'
    }
    if (password.length < 8) {
      next.password = 'Use at least 8 characters.'
    }
    if (!agreed) {
      next.terms = 'You need to agree to continue.'
    }
    return next
  }

  // Put the server's message next to the field it is about when we can tell which one that is.
  function showServerError(err) {
    const m = err.message.toLowerCase()
    if (err.status === 409 && m.includes('email') && !m.includes('username')) {
      setErrors({ email: err.message })
    } else if (err.status === 409 && m.includes('username') && !m.includes('email')) {
      setErrors({ username: err.message })
    } else {
      setErrors({ form: err.message })
    }
  }

  async function submit(e) {
    e.preventDefault()
    const next = validate()
    setErrors(next)
    if (Object.keys(next).length > 0) return

    setSubmitting(true)
    try {
      await signUp({ username, email: email.trim(), password })
      navigate('/')
    } catch (err) {
      showServerError(err)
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
          Log every film.
          <br />
          <span className="text-accent">Keep every thought.</span>
        </>
      }
    >
      <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-accent">Join Reelix</div>
      <h1 className="m-0 mt-3.5 text-[clamp(36px,4.4vw,48px)] font-extrabold leading-none tracking-[-0.03em]">
        Create your account
      </h1>
      <p className="mt-3.5 text-base text-ink-soft">
        Start a diary, build a watchlist and follow people with good taste.
      </p>

      <form onSubmit={submit} noValidate className="mt-7 flex flex-col gap-[18px]">
        <TextField
          id="su-username"
          label="Username"
          type="text"
          autoComplete="username"
          placeholder="yourname"
          hint="3 to 20 letters, numbers or underscores. This appears in your profile link."
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          error={errors.username}
        />
        <TextField
          id="su-email"
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={errors.email}
        />
        <PasswordField
          id="su-password"
          label="Password"
          autoComplete="new-password"
          placeholder="At least 8 characters"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
        />

        <div>
          <div className="flex items-start gap-3">
            <input
              id="su-terms"
              type="checkbox"
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
              aria-invalid={errors.terms ? 'true' : undefined}
              aria-describedby={errors.terms ? 'su-terms-error' : undefined}
              className="mt-0.5 h-5 w-5 flex-none accent-accent"
            />
            <label htmlFor="su-terms" className="text-sm text-ink-soft">
              I agree to the{' '}
              <Link to="/terms" className="text-ink underline">
                Terms
              </Link>{' '}
              and the{' '}
              <Link to="/privacy" className="text-ink underline">
                Privacy Policy
              </Link>
              .
            </label>
          </div>
          {errors.terms && (
            <span id="su-terms-error" role="alert" className="mt-2 block text-[13px] text-danger">
              {errors.terms}
            </span>
          )}
        </div>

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
          {submitting ? 'Creating account…' : 'Create account'}
        </button>
      </form>

      <div className="mt-6 flex items-center gap-4 text-sm text-muted">
        <span className="h-px flex-1 bg-line" />
        or
        <span className="h-px flex-1 bg-line" />
      </div>
      <div className="mt-6">
        <GoogleButton onCredential={google} onError={(message) => setErrors({ form: message })} />
        <p className="mt-3 text-center text-[13px] text-muted">
          By continuing with Google you agree to the{' '}
          <Link to="/terms" className="underline">
            Terms
          </Link>{' '}
          and{' '}
          <Link to="/privacy" className="underline">
            Privacy Policy
          </Link>
          .
        </p>
      </div>

      <p className="mt-[26px] text-[15px] text-ink-soft">
        Already a member?{' '}
        <Link to="/signin" className="font-semibold text-accent">
          Sign in
        </Link>
      </p>
    </AuthLayout>
  )
}