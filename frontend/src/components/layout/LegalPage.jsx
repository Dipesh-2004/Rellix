import { useEffect } from 'react'
import SiteHeader from './SiteHeader.jsx'
import SiteFooter from './SiteFooter.jsx'

// A heading inside a legal page.
export function LegalHeading({ children }) {
  return <h2 className="m-0 mt-6 text-[24px] font-extrabold tracking-[-0.02em] text-ink">{children}</h2>
}

// The shared layout for the Privacy, Terms and Contact pages.
export default function LegalPage({ title, updated, children }) {
  useEffect(() => {
    document.title = `${title} | Reelix`
  }, [title])

  return (
    <>
      <SiteHeader />
      <main className="gutter mx-auto max-w-[760px] pb-20 pt-12 box-content">
        <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-accent">Reelix</div>
        <h1 className="m-0 mt-2.5 text-[clamp(36px,5vw,52px)] font-extrabold leading-[1.02] tracking-[-0.03em]">
          {title}
        </h1>
        {updated && <p className="mt-3 text-sm text-muted">Last updated: {updated}</p>}
        <div className="mt-8 flex flex-col gap-4 text-[17px] leading-[1.7] text-ink-soft">{children}</div>
      </main>
      <SiteFooter />
    </>
  )
}