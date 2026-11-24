import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'
import { api } from '../lib/api.js'
import AuthLayout from '../components/auth/AuthLayout.jsx'
import GoogleButton from '../components/auth/GoogleButton.jsx'
import TextField from '../components/auth/TextField.jsx'
import PasswordField from '../components/auth/PasswordField.jsx'

const glow = 'radial-gradient(70% 80% at 45% 45%, #3FA5C9 0%, #0F4C66 38%, #07121a 70%, #0B0A09 100%)'

const primaryButton =
  'h-[52px] cursor-pointer rounded-full border-0 bg-accent text-base font-bold text-accent-ink disabled:cursor-wait disabled:opacity-60'
const linkButton = 'cursor-pointer border-0 bg-transparent p-0 text-sm text-ink-soft underline disabled:cursor-default disabled:no-underline disabled:opacity-60'

export default function SignUp() {
  const { signUp, signInWithGoogle } = useAuth()
  const navigate = useNavigate()

  // Three steps: "email" (type it), "code" (type the code we emailed), "details" (username and password).
  const [step, setStep] = useState('email')
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [agreed, setAgreed] = useState(false)
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [cooldown, setCooldown] = useState(0)

  useEffect(() => {
    document.title = 'Create account | Reelix'
  }, [])

  // Counts down the wait before a new code can be asked for.
  useEffect(() => {
    if (cooldown <= 0) return
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000)
    return () => clearTimeout(timer)
  }, [cooldown])

  // Put the server's message next to the field it is about when we can tell which one that is.
  function showServerError(err) {
    const m = err.message.toLowerCase()
    if (step === 'email' && err.status === 409) {
      setErrors({ email: err.message })
    } else if (step === 'details' && err.status === 409 && m.includes('username') && !m.includes('email')) {
      setErrors({ username: err.message })
    } else {
      setErrors({ form: err.message })
    }
  }

  async function requestCode() {
    setSubmitting(true)
    try {
      await api('/auth/email-code', { method: 'POST', body: { email: email.trim() } })
      setStep('code')
      setCode('')
      setCooldown(60)
    } catch (err) {
      showServerError(err)
    } finally {
      setSubmitting(false)
    }
  }

  function submitEmail(e) {
    e.preventDefault()
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setErrors({ email: 'Enter a valid email address.' })
      return
    }
    setErrors({})
    requestCode()
  }

  async function submitCode(e) {
    e.preventDefault()
    if (!/^\d{6}$/.test(code)) {
      setErrors({ code: 'Enter the 6-digit code from the email.' })
      return
    }
    setErrors({})
    setSubmitting(true)
    try {
      await api('/auth/email-code/verify', { method: 'POST', body: { email: email.trim(), code } })
      setStep('details')
    } catch (err) {
      if (err.status === 400) setErrors({ code: err.message })
      else setErrors({ form: err.message })
    } finally {
      setSubmitting(false)
    }
  }

  function resend() {
    setErrors({})
    requestCode()
  }

  function changeEmail() {
    setStep('email')
    setCode('')
    setErrors({})
  }

  function validateDetails() {
    const next = {}
    if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) {
      next.username = 'Use 3 to 20 letters, numbers or underscores.'
    }
    if (password.length < 8) {
      next.password = 'Use at least 8 characters.'
    }
    if (!agreed) {
      next.terms = 'You need to agree to continue.'
    }
    return next
  }

  async function submitDetails(e) {
    e.preventDefault()
    const next = validateDetails()
    setErrors(next)
    if (Object.keys(next).length > 0) return

    setSubmitting(true)
    try {
      await signUp({ username, email: email.trim(), password, code })
      navigate('/')
    } catch (err) {
      if (err.status === 400 && err.message.toLowerCase().includes('code')) {
        // The code ran out while the person was choosing a password. Go back and ask for a new one.
        setStep('code')
        setCode('')
        setErrors({ form: err.message })
      } else {
        showServerError(err)
      }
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

  const heading = {
    email: ['Create your account', 'Start a diary, build a watchlist and follow people with good taste.'],
    code: ['Check your email', `We sent a 6-digit code to ${email.trim()}. It works for 10 minutes.`],
    details: ['Almost there', 'Your email is confirmed. Choose a username and a password.'],
  }[step]

  const formError = errors.form && (
    <div role="alert" className="rounded-xl border border-danger px-4 py-3 text-sm text-danger">
      {errors.form}
    </div>
  )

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
        {heading[0]}
      </h1>
      <p className="mt-3.5 text-base text-ink-soft">{heading[1]}</p>

      {step === 'email' && (
        <form onSubmit={submitEmail} noValidate className="mt-7 flex flex-col gap-[18px]">
          <TextField
            id="su-email"
            label="Email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            hint="We will email you a code to confirm this address is yours."
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={errors.email}
          />
          {formError}
          <button type="submit" disabled={submitting} className={primaryButton}>
            {submitting ? 'Sending code…' : 'Send code'}
          </button>
        </form>
      )}

      {step === 'code' && (
        <form onSubmit={submitCode} noValidate className="mt-7 flex flex-col gap-[18px]">
          <TextField
            id="su-code"
            label="6-digit code"
            type="text"
            autoComplete="one-time-code"
            placeholder="123456"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            error={errors.code}
          />
          {formError}
          <button type="submit" disabled={submitting} className={primaryButton}>
            {submitting ? 'Checking…' : 'Confirm code'}
          </button>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button type="button" onClick={resend} disabled={submitting || cooldown > 0} className={linkButton}>
              {cooldown > 0 ? `Send a new code in ${cooldown}s` : 'Send a new code'}
            </button>
            <button type="button" onClick={changeEmail} className={linkButton}>
              Use a different email
            </button>
          </div>
          <p className="m-0 text-[13px] text-muted">Can't see it? Check your spam folder.</p>
        </form>
      )}

      {step === 'details' && (
        <form onSubmit={submitDetails} noValidate className="mt-7 flex flex-col gap-[18px]">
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

          {formError}

          <button type="submit" disabled={submitting} className={primaryButton}>
            {submitting ? 'Creating account…' : 'Create account'}
          </button>
        </form>
      )}

      {step === 'email' && (
        <>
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
        </>
      )}

      <p className="mt-[26px] text-[15px] text-ink-soft">
        Already a member?{' '}
        <Link to="/signin" className="font-semibold text-accent">
          Sign in
        </Link>
      </p>
    </AuthLayout>
  )
}