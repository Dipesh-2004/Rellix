import { useState } from 'react'
import { Link } from 'react-router-dom'
import { footerColumns } from '../../data/sample.js'

export default function SiteFooter() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)

  function subscribe(e) {
    e.preventDefault()
    // Later this sends the email to the backend. For now it only shows a thank-you.
    if (email.trim()) setSent(true)
  }

  return (
    <footer className="gutter border-t border-line pb-10 pt-16">
      <div className="flex flex-wrap items-start justify-between gap-x-16 gap-y-12">
        <div className="min-w-0 max-w-[380px] flex-[1_1_320px]">
          <h2 className="m-0 text-[26px] font-extrabold tracking-[-0.02em]">Stay in the loop.</h2>
          <p className="mt-2.5 text-[15px] text-ink-soft">
            Get the best film picks and updates delivered to your inbox.
          </p>
          <form
            onSubmit={subscribe}
            className="mt-[22px] flex h-14 items-center gap-2.5 rounded-full border border-ink/30 pl-[22px] pr-1.5"
          >
            <label htmlFor="footer-email" className="sr-only">
              Email address
            </label>
            <input
              id="footer-email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value)
                setSent(false)
              }}
              placeholder="Enter your email"
              className="h-11 min-w-0 flex-1 border-0 bg-transparent text-[15px] text-ink outline-none placeholder:text-muted"
            />
            <button
              type="submit"
              aria-label="Subscribe"
              className="grid h-11 w-11 flex-none cursor-pointer place-items-center rounded-full border-0 bg-accent text-accent-ink"
            >
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </button>
          </form>
          <p role="status" className="mt-3 min-h-5 text-sm text-accent">
            {sent ? 'Thanks. Check your inbox to confirm.' : ''}
          </p>
        </div>

        <div className="flex flex-[1_1_420px] flex-wrap gap-x-14 gap-y-8">
          {footerColumns.map((col) => (
            <nav key={col.title} aria-label={col.title} className="flex flex-col gap-3 text-[15px] text-ink-soft">
              <span className="text-xs font-bold uppercase tracking-[0.1em] text-ink">{col.title}</span>
              {col.links.map((label) => (
                <Link key={label} to={`/${label.toLowerCase()}`} className="hover:text-accent">
                  {label}
                </Link>
              ))}
            </nav>
          ))}
        </div>

        <div aria-hidden="true" className="flex-none text-[132px] font-extrabold leading-[0.8] tracking-[-0.06em] text-accent">
          R
        </div>
      </div>

      <div className="mt-12 flex flex-wrap justify-between gap-x-6 gap-y-2 border-t border-line pt-6 text-[13px] text-muted">
        <span>© {new Date().getFullYear()} Reelix. All rights reserved.</span>
        <span>This product uses the TMDB API but is not endorsed or certified by TMDB.</span>
      </div>
    </footer>
  )
}