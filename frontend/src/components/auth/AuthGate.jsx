import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext.jsx'
import { LogoMark } from '../layout/Logo.jsx'

// The popup shown to a visitor who isn't signed in and tried to do something that needs an account.
export function AuthPromptDialog({ open, reason, onClose }) {
  const dialog = useRef(null)

  useEffect(() => {
    const el = dialog.current
    if (!el) return
    if (open && !el.open) el.showModal()
    if (!open && el.open) el.close()
  }, [open])

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      // A click on the dark area around the card closes it. Clicks on the card itself do not.
      onClick={(e) => e.target === e.currentTarget && onClose()}
      aria-label="Sign in to continue"
      className="m-auto max-h-none max-w-none border-0 bg-transparent p-0 backdrop:bg-black/75 backdrop:backdrop-blur-sm"
    >
      {open && (
        <div className="relative w-[min(420px,92vw)] rounded-2xl border border-line-strong bg-surface p-8 text-center shadow-[0_24px_80px_rgba(0,0,0,0.7)]">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="absolute right-4 top-4 grid h-9 w-9 cursor-pointer place-items-center rounded-full border-0 bg-transparent text-lg text-muted hover:bg-surface-2 hover:text-ink"
          >
            ✕
          </button>

          <div className="flex items-center justify-center gap-3 text-accent">
            <LogoMark className="h-10 w-10" />
            <span className="text-[30px] font-extrabold leading-none tracking-[-0.04em]">Reelix</span>
          </div>

          <h2 className="m-0 mt-7 text-[22px] font-bold leading-snug text-ink">
            Join Reelix to {reason || 'get access to all features'}
          </h2>
          <p className="m-0 mt-2.5 text-sm font-semibold text-accent">It’s free</p>

          <Link
            to="/signup"
            className="mt-7 inline-flex h-[52px] w-full items-center justify-center rounded-full bg-accent text-base font-bold text-accent-ink"
          >
            Sign up
          </Link>
          <p className="m-0 mt-4 text-sm text-ink-soft">
            Already have an account?{' '}
            <Link to="/signin" className="font-semibold text-ink underline hover:text-accent">
              Login
            </Link>
          </p>
        </div>
      )}
    </dialog>
  )
}

// Use on any page. Call gate("what they tried to do") before an action that needs an account.
// It returns true when the person is signed in, so you can carry on. Otherwise it opens the popup and returns false.
//
//   const { gate, authDialog } = useAuthGate()
//   if (!gate('save films to your watchlist')) return
//   ...and put {authDialog} somewhere in the page.
export function useAuthGate() {
  const { user, loading } = useAuth()
  const [reason, setReason] = useState(null)

  const gate = useCallback(
    (why) => {
      if (user) return true
      if (!loading) setReason(why || '')
      return false
    },
    [user, loading],
  )

  const authDialog = <AuthPromptDialog open={reason !== null} reason={reason} onClose={() => setReason(null)} />

  return { gate, authDialog }
}