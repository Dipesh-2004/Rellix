import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import AuthLayout from '../components/auth/AuthLayout.jsx'
import TextField from '../components/auth/TextField.jsx'
import PasswordField from '../components/auth/PasswordField.jsx'

const glow = 'radial-gradient(70% 80% at 55% 45%, #E8541E 0%, #8A2C13 36%, #2a0f08 66%, #0B0A09 100%)'

export default function SignIn() {
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState({})

  useEffect(() => {
    document.title = 'Sign in | Reelix'
  }, [])

  function submit(e) {
    e.preventDefault()
    const next = {}
    if (!identifier.trim()) next.identifier = 'Enter your email or username.'
    if (!password) next.password = 'Enter your password.'
    setErrors(next)

    if (Object.keys(next).length === 0) {
      // Next step: send these to the backend (POST /auth/login).
      console.log('Ready to sign in as', identifier)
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
        <button
          type="submit"
          className="h-[52px] cursor-pointer rounded-full border-0 bg-accent text-base font-bold text-accent-ink"
        >
          Sign in
        </button>
      </form>

      <p className="mt-7 text-[15px] text-ink-soft">
        New to Reelix?{' '}
        <Link to="/signup" className="font-semibold text-accent">
          Create an account
        </Link>
      </p>
    </AuthLayout>
  )
}