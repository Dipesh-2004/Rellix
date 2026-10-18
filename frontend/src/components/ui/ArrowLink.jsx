import { Link } from 'react-router-dom'

// Text link with a circled arrow. Used at the end of each section header on the Home page.
export default function ArrowLink({ to, children }) {
  return (
    <Link to={to} className="inline-flex items-center gap-3.5 text-[15px] font-semibold hover:text-accent">
      {children}
      <span
        aria-hidden="true"
        className="grid h-10 w-10 place-items-center rounded-full border-[1.5px] border-accent text-accent"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
      </span>
    </Link>
  )
}