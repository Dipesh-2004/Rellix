import { Link } from 'react-router-dom'
import { footerColumns } from '../../data/sample.js'

// These links lead to pages that don't exist yet, so they stay hidden.
const HIDDEN = new Set(['Cookies'])

// Most links go to "/" plus their name in lowercase ("Contact" goes to /contact).
// If a link's name doesn't match its address, list it here.
const PATHS = {
  'About Us': '/about',
}

const pathFor = (label) => PATHS[label] ?? `/${label.toLowerCase()}`

export default function SiteFooter() {
  const columns = footerColumns
    .map((col) => ({ ...col, links: col.links.filter((label) => !HIDDEN.has(label)) }))
    .filter((col) => col.links.length > 0)

  return (
    <footer className="gutter border-t border-line pb-10 pt-16">
      <div className="flex flex-wrap items-start justify-between gap-x-16 gap-y-12">
        <div className="min-w-0 max-w-[380px] flex-[1_1_320px]">
          <div className="text-[44px] font-extrabold leading-none tracking-[-0.04em] text-accent">Reelix</div>
          <p className="mt-4 text-[15px] leading-[1.6] text-ink-soft">
            Log the films you watch, rate them, write your thoughts, and find what to watch next.
          </p>
        </div>

        <div className="flex flex-[1_1_420px] flex-wrap gap-x-14 gap-y-8">
          {columns.map((col) => (
            <nav key={col.title} aria-label={col.title} className="flex flex-col gap-3 text-[15px] text-ink-soft">
              <span className="text-xs font-bold uppercase tracking-[0.1em] text-ink">{col.title}</span>
              {col.links.map((label) => (
                <Link key={label} to={pathFor(label)} className="hover:text-accent">
                  {label}
                </Link>
              ))}
            </nav>
          ))}
        </div>
      </div>

      <div className="mt-12 flex flex-wrap justify-between gap-x-6 gap-y-2 border-t border-line pt-6 text-[13px] text-muted">
        <span>© {new Date().getFullYear()} Reelix. All rights reserved.</span>
      </div>
    </footer>
  )
}