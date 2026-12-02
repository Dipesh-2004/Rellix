import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import SiteHeader from './SiteHeader.jsx'
import SiteFooter from './SiteFooter.jsx'

// Smooth scrolling when you click a link in the side menu (off for people who turned animations off).
const styles = `
html { scroll-behavior: smooth; }
@media (prefers-reduced-motion: reduce) { html { scroll-behavior: auto; } }
`

// "Who can see it" -> "who-can-see-it"
function slugify(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
}

// A heading inside a page (kept so older pages still work).
export function LegalHeading({ children }) {
  return <h2 className="m-0 mt-6 text-[24px] font-extrabold tracking-[-0.02em] text-ink">{children}</h2>
}

// The top of the page: a soft lime glow, the transparent menu, a small label, a big title and a short intro.
// Contact uses this too, so all three pages look like one family.
export function PageShell({ title, label = 'Reelix', updated, intro, children }) {
  useEffect(() => {
    document.title = `${title} | Reelix`
  }, [title])

  return (
    <>
      <style>{styles}</style>
      <div className="relative overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background: 'radial-gradient(60% 70% at 50% 0%, rgba(214,242,74,0.14) 0%, rgba(11,10,9,0) 70%)',
          }}
        />
        <SiteHeader transparent />
        <div className="gutter relative pb-14 pt-36 text-center">
          <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-accent">{label}</div>
          <h1 className="m-0 mt-4 text-[clamp(40px,6vw,76px)] font-extrabold leading-[1] tracking-[-0.035em]">
            {title}
          </h1>
          {updated && (
            <p className="m-0 mt-5">
              <span className="inline-block rounded-full border border-line-strong bg-surface px-4 py-1.5 text-sm text-muted">
                Last updated: {updated}
              </span>
            </p>
          )}
          {intro && <p className="mx-auto mt-6 max-w-[600px] text-xl leading-[1.55] text-ink-soft">{intro}</p>}
        </div>
      </div>
      <main>{children}</main>
      <SiteFooter />
    </>
  )
}

// Finds which section is on screen, so the side menu can highlight it.
function useActiveSection(ids) {
  const [active, setActive] = useState(ids[0])
  const key = ids.join('|')

  useEffect(() => {
    const els = key
      .split('|')
      .map((id) => document.getElementById(id))
      .filter(Boolean)
    if (els.length === 0 || !('IntersectionObserver' in window)) return undefined

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
        if (visible[0]) setActive(visible[0].target.id)
      },
      { rootMargin: '-20% 0px -65% 0px' },
    )
    els.forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [key])

  return active
}

// The layout for Privacy and Terms: a side menu on the left, one card per section on the right.
// sections = [{ title: 'What we keep', content: <>...</> }, ...]
export default function LegalPage({ title, updated, intro, sections }) {
  const items = sections.map((s, i) => ({
    ...s,
    id: slugify(s.title),
    number: String(i + 1).padStart(2, '0'),
  }))
  const active = useActiveSection(items.map((i) => i.id))

  return (
    <PageShell title={title} label="Legal" updated={updated} intro={intro}>
      <div className="gutter pb-24">
        <div className="mx-auto grid max-w-[1100px] gap-10 lg:grid-cols-[230px_1fr]">
          {/* Phones: a row of small buttons to jump around */}
          <nav aria-label="On this page" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 lg:hidden">
            {items.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                className="flex-none rounded-full border border-line-strong bg-surface px-4 py-2 text-sm font-semibold text-ink-soft hover:text-accent"
              >
                {item.title}
              </a>
            ))}
          </nav>

          {/* Computers: a menu that stays in view while you scroll */}
          <nav aria-label="On this page" className="hidden lg:block">
            <div className="sticky top-28">
              <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">On this page</div>
              <ul className="m-0 mt-4 flex list-none flex-col gap-1 p-0">
                {items.map((item) => (
                  <li key={item.id}>
                    <a
                      href={`#${item.id}`}
                      className={`flex items-baseline gap-3 rounded-xl px-3 py-2 text-[15px] font-semibold hover:text-accent ${
                        active === item.id ? 'bg-surface text-accent' : 'text-ink-soft'
                      }`}
                    >
                      <span className="text-xs text-muted">{item.number}</span>
                      {item.title}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </nav>

          <div className="flex min-w-0 flex-col gap-5">
            {items.map((item) => (
              <section
                key={item.id}
                id={item.id}
                aria-labelledby={`${item.id}-title`}
                className="scroll-mt-28 rounded-[22px] border border-line bg-surface p-7 md:p-9"
              >
                <div className="text-xs font-bold tracking-[0.14em] text-accent">{item.number}</div>
                <h2
                  id={`${item.id}-title`}
                  className="m-0 mt-2 text-[clamp(24px,2.6vw,30px)] font-extrabold tracking-[-0.02em] text-ink"
                >
                  {item.title}
                </h2>
                <div className="mt-5 flex flex-col gap-4 text-[17px] leading-[1.7] text-ink-soft">{item.content}</div>
              </section>
            ))}

            <div className="rounded-[22px] bg-accent p-7 text-accent-ink md:p-9">
              <div className="text-xl font-extrabold tracking-[-0.01em]">Still have a question?</div>
              <p className="mt-2 text-base opacity-80">We read every message.</p>
              <Link
                to="/contact"
                className="mt-5 inline-flex h-12 items-center rounded-full bg-accent-ink px-6 text-sm font-bold text-accent hover:opacity-90"
              >
                Contact us
              </Link>
            </div>
          </div>
        </div>
      </div>
    </PageShell>
  )
}