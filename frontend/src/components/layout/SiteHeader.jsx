import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext.jsx'
import { avatarSrc } from '../../lib/avatar.js'
import Logo from './Logo.jsx'
import NotificationBell from './NotificationBell.jsx'

const NAV = [
  ['Movies', '/movies'],
  ['Watchlists', '/watchlists'],
  ['Diary', '/diary'],
  ['Lists', '/lists'],
  ['Community', '/community'],
]

const menuItem = 'block w-full cursor-pointer rounded-xl border-0 bg-transparent px-4 py-2.5 text-left text-[15px] text-ink hover:bg-surface-2 hover:text-accent'

function AccountMenu() {
  const { user, signOut } = useAuth()
  const [open, setOpen] = useState(false)
  const [brokenSrc, setBrokenSrc] = useState(null)
  const box = useRef(null)
  const { pathname } = useLocation()

  // The member's photo, if they have one and it loads. Otherwise their first letter is shown.
  const photo = avatarSrc(user.avatar_url)
  const showPhoto = photo && photo !== brokenSrc
  const isStaff = user.role === 'admin' || user.role === 'moderator'

  // Close the menu when you go to another page, press Esc, or click outside it.
  useEffect(() => setOpen(false), [pathname])
  useEffect(() => {
    if (!open) return
    const onDown = (e) => box.current && !box.current.contains(e.target) && setOpen(false)
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account menu"
        className="grid h-11 w-11 cursor-pointer place-items-center overflow-hidden rounded-full border-0 bg-accent p-0 text-lg font-bold text-accent-ink"
      >
        {showPhoto ? (
          <img
            src={photo}
            alt=""
            onError={() => setBrokenSrc(photo)}
            className="h-full w-full object-cover"
          />
        ) : (
          user.username[0].toUpperCase()
        )}
      </button>

      {open && (
        <div role="menu" className="absolute right-0 top-full z-50 mt-3 w-60 rounded-2xl border border-line-strong bg-surface p-2 shadow-[0_24px_60px_rgba(0,0,0,0.55)]">
          <div className="px-4 pb-2 pt-2.5">
            <div className="truncate text-[15px] font-semibold">{user.display_name || user.username}</div>
            <div className="truncate text-sm text-muted">{user.username}</div>
          </div>
          <div className="my-1 border-t border-line" />
          <Link role="menuitem" to={`/u/${user.username}`} className={menuItem}>
            Profile
          </Link>
          <Link role="menuitem" to="/diary" className={menuItem}>
            Diary
          </Link>
          <Link role="menuitem" to="/watchlist" className={menuItem}>
            Watchlist
          </Link>
          <Link role="menuitem" to="/interested" className={menuItem}>
            Interested
          </Link>
          <Link role="menuitem" to="/settings" className={menuItem}>
            Settings
          </Link>
          {isStaff && (
            <Link role="menuitem" to="/admin" className={menuItem}>
              Admin
            </Link>
          )}
          <div className="my-1 border-t border-line" />
          <button type="button" role="menuitem" onClick={signOut} className={menuItem}>
            Sign out
          </button>
        </div>
      )}
    </div>
  )
}

// The ☰ button and the list of main links that opens under the bar. Only used on phones and small screens.
function MobileNav() {
  const [open, setOpen] = useState(false)
  const box = useRef(null)
  const { pathname } = useLocation()

  // Close it when you go to another page, press Esc, or click outside it.
  useEffect(() => setOpen(false), [pathname])
  useEffect(() => {
    if (!open) return
    const onDown = (e) => box.current && !box.current.contains(e.target) && setOpen(false)
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={box} className="md:hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? 'Close menu' : 'Open menu'}
        aria-expanded={open}
        aria-controls="mobile-nav"
        className="grid h-11 w-11 cursor-pointer place-items-center border-0 bg-transparent p-0 text-ink hover:text-accent"
      >
        <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
        </svg>
      </button>

      {open && (
        <nav
          id="mobile-nav"
          aria-label="Main"
          className="absolute inset-x-0 top-full z-40 border-b border-line bg-bg px-[var(--gutter,1.25rem)] pb-4 pt-2 shadow-[0_24px_40px_rgba(0,0,0,0.5)]"
        >
          {NAV.map(([label, to]) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `block border-b border-line py-4 text-lg font-semibold last:border-b-0 ${
                  isActive ? 'text-accent' : 'text-ink hover:text-accent'
                }`
              }
            >
              {label}
            </NavLink>
          ))}
        </nav>
      )}
    </div>
  )
}

// "transparent" keeps the page's own background, with no line under the bar.
// "overlay" floats the bar on top of a big picture (the film page), with a soft dark fade so the links stay readable.
export default function SiteHeader({ transparent = false, overlay = false }) {
  const { user, loading } = useAuth()

  const look = overlay
    ? 'absolute inset-x-0 top-0 z-30 bg-gradient-to-b from-black/80 via-black/40 to-transparent'
    : `relative z-20 ${transparent ? '' : 'border-b border-line bg-bg'}`

  return (
    <header className={`gutter flex items-center justify-between gap-x-4 py-4 md:flex-wrap md:gap-x-8 md:gap-y-3 md:py-5 ${look}`}>
      <Logo />

      {/* The main links sit in the middle on a laptop. On a phone they move into the ☰ menu. */}
      <nav aria-label="Main" className="hidden flex-wrap gap-x-9 gap-y-2 text-[15px] font-medium md:flex">
        {NAV.map(([label, to]) => (
          <NavLink key={to} to={to} className={({ isActive }) => (isActive ? 'text-accent' : 'hover:text-accent')}>
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="flex items-center gap-1 sm:gap-3 md:gap-5">
        <Link to="/search" aria-label="Search" className="grid h-11 w-11 place-items-center hover:text-accent">
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" />
          </svg>
        </Link>

        {loading ? (
          <div aria-hidden="true" className="h-11 w-24" />
        ) : user ? (
          <>
            <NotificationBell />
            <AccountMenu />
          </>
        ) : (
          <Link
            to="/signin"
            className="inline-flex h-11 items-center rounded-full bg-accent px-5 text-[15px] font-bold text-accent-ink md:h-[54px] md:px-7 md:text-[17px]"
          >
            Sign in
          </Link>
        )}

        <MobileNav />
      </div>
    </header>
  )
}