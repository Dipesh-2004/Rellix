import { Link, NavLink } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext.jsx'

const navLinks = [
  { to: '/movies', label: 'Movies' },
  { to: '/watchlists', label: 'Watchlists' },
  { to: '/diary', label: 'Diary' },
  { to: '/lists', label: 'Lists' },
  { to: '/community', label: 'Community' },
]

// transparent: sits over the hero glow on Home, with no bottom border.
// Other pages use the default, which has a thin bottom line.
export default function SiteHeader({ transparent = false }) {
  const { user, loading, signOut } = useAuth()

  return (
    <header
      className={`gutter relative z-20 flex flex-wrap items-center justify-between gap-x-8 gap-y-4 py-5 ${
        transparent ? '' : 'border-b border-line'
      }`}
    >
      <Link to="/" className="text-[32px] font-extrabold tracking-[-0.04em] text-accent">
        Reelix
      </Link>

      <nav aria-label="Main" className="flex flex-wrap gap-x-9 gap-y-2 text-[15px] font-medium">
        {navLinks.map((l) => (
          <NavLink
            key={l.to}
            to={l.to}
            className={({ isActive }) => (isActive ? 'text-accent' : 'hover:text-accent')}
          >
            {l.label}
          </NavLink>
        ))}
      </nav>

      <div className="flex items-center gap-4">
        <Link to="/search" aria-label="Search" className="grid h-11 w-11 place-items-center rounded-full">
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" />
          </svg>
        </Link>

        {loading ? null : user ? (
          <>
            <span className="hidden text-[15px] font-semibold sm:inline">@{user.username}</span>
            <button
              type="button"
              onClick={signOut}
              className="inline-flex h-11 cursor-pointer items-center rounded-full border border-ink/30 bg-transparent px-5 text-[15px] font-semibold text-ink hover:text-accent"
            >
              Sign out
            </button>
          </>
        ) : (
          <Link
            to="/signin"
            className="inline-flex h-11 items-center rounded-full bg-accent px-6 text-[15px] font-bold text-accent-ink"
          >
            Sign in
          </Link>
        )}
      </div>
    </header>
  )
}