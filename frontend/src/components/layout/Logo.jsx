import { Link } from 'react-router-dom'

// The Reelix mark: a lime rounded square with an "R" whose round part is a film reel (it has a hub dot).
export function LogoMark({ className = 'h-10 w-10' }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 32 32" className={`${className} text-accent`}>
      <rect width="32" height="32" rx="9" fill="currentColor" />
      <g fill="none" stroke="#0B0A09" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M10.5 7.5V24.5" />
        <circle cx="16.8" cy="12.6" r="5.1" />
        <path d="M15.6 17.9L22.6 24.5" />
      </g>
      <circle cx="16.8" cy="12.6" r="1.3" fill="#0B0A09" />
    </svg>
  )
}

// The mark and the name together, as a link to the home page.
export default function Logo() {
  return (
    <Link to="/" aria-label="Reelix home" className="inline-flex items-center gap-3 text-accent">
      <LogoMark />
      <span className="text-[32px] font-extrabold leading-none tracking-[-0.04em]">Reelix</span>
    </Link>
  )
}