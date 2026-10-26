import { useState } from 'react'
import { useAuthGate } from '../auth/AuthGate.jsx'

const REGIONS = {
  IN: 'India',
  NP: 'Nepal',
  US: 'United States',
  GB: 'United Kingdom',
  CA: 'Canada',
  AU: 'Australia',
  DE: 'Germany',
  FR: 'France',
  ES: 'Spain',
  JP: 'Japan',
  KR: 'South Korea',
  BR: 'Brazil',
}

// Platforms whose own search page we can open with the film's title filled in.
// Anything not listed here opens a web search for "<title> <platform>" instead.
const SEARCH_URLS = [
  [/^netflix/i, (q) => `https://www.netflix.com/search?q=${q}`],
  [/^amazon prime video|^prime video/i, (q) => `https://www.primevideo.com/search?phrase=${q}`],
  [/^youtube/i, (q) => `https://www.youtube.com/results?search_query=${q}%20full%20movie`],
  [/^apple tv/i, (q) => `https://tv.apple.com/search?term=${q}`],
  [/^google play/i, (q) => `https://play.google.com/store/search?q=${q}&c=movies`],
  [/^hulu/i, (q) => `https://www.hulu.com/search?q=${q}`],
]

// Where clicking a platform should go.
function platformUrl(name, title, fallback) {
  if (!title) return fallback || undefined
  const q = encodeURIComponent(title)
  const known = SEARCH_URLS.find(([pattern]) => pattern.test(name))
  if (known) return known[1](q)
  return `https://www.google.com/search?q=${encodeURIComponent(`${title} ${name} watch`)}`
}

function savedRegion() {
  try {
    return localStorage.getItem('reelix_region')
  } catch {
    return null
  }
}

// The country the person most likely lives in: their last choice, else the country of their browser language.
function startRegion(watch) {
  const saved = savedRegion()
  if (saved && REGIONS[saved]) return saved
  const guess = (navigator.language || '').split('-')[1]?.toUpperCase()
  if (guess && REGIONS[guess]) return guess
  return Object.keys(watch)[0] || 'IN'
}

// "Netflix Standard with Ads" and "Netflix" are the same service. Show the plain name once.
function baseName(name) {
  return name
    .replace(/\s+(standard|basic|premium)?\s*with\s+ads$/i, '')
    .replace(/\s+amazon\s+channel$/i, '')
    .trim()
}

function uniqueServices(items) {
  const seen = new Set()
  const out = []
  for (const p of items || []) {
    const name = baseName(p.name)
    const key = name.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    out.push({ ...p, name })
  }
  return out
}

function Group({ label, items, title, fallback, gate }) {
  const services = uniqueServices(items)
  if (services.length === 0) return null
  return (
    <div>
      <div className="text-[13px] font-semibold uppercase tracking-[0.1em] text-muted">{label}</div>
      <ul className="m-0 mt-3 flex list-none flex-wrap gap-3 p-0">
        {services.map((p) => (
          <li key={p.id}>
            <a
              href={platformUrl(p.name, title, fallback)}
              target="_blank"
              rel="noopener noreferrer"
              // Visitors who aren't signed in get the "join Reelix" popup instead of leaving the site.
              onClick={(e) => {
                if (!gate('see where to watch this film')) e.preventDefault()
              }}
              title={`Find ${title || 'this film'} on ${p.name}`}
              className="flex items-center gap-3 rounded-2xl border border-line bg-surface py-2 pl-2 pr-5 transition hover:border-accent"
            >
              <span className="grid h-11 w-11 flex-none place-items-center overflow-hidden rounded-xl bg-surface-2">
                {p.logo_url ? (
                  <img src={p.logo_url} alt="" loading="lazy" className="h-full w-full object-cover" />
                ) : (
                  <span className="text-xs font-bold">{p.name[0]}</span>
                )}
              </span>
              <span className="text-[15px] font-semibold text-ink">{p.name}</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default function WhereToWatch({ watch, title }) {
  const regions = Object.keys(watch || {})
  const [region, setRegion] = useState(() => startRegion(watch || {}))
  const { gate, authDialog } = useAuthGate()

  // Nothing known in any country: show nothing at all.
  if (regions.length === 0) return null

  function choose(code) {
    setRegion(code)
    try {
      localStorage.setItem('reelix_region', code)
    } catch {
      /* fine, it just won't be remembered */
    }
  }

  const here = watch[region]

  return (
    <section aria-labelledby="watch-h">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-accent">Where to watch</div>
          <h2 id="watch-h" className="m-0 mt-2.5 text-[28px] font-extrabold leading-[1.05] tracking-[-0.02em]">
            Available on
          </h2>
        </div>
        <label className="flex items-center gap-2.5 text-sm text-muted">
          <span className="sr-only">Country</span>
          <select
            value={region}
            onChange={(e) => choose(e.target.value)}
            aria-label="Country"
            className="h-11 cursor-pointer rounded-full border border-line-strong bg-surface px-4 text-[15px] text-ink"
          >
            {Object.entries(REGIONS).map(([code, name]) => (
              <option key={code} value={code}>
                {name}
              </option>
            ))}
          </select>
        </label>
      </div>

      {here ? (
        <div className="mt-6 flex flex-wrap gap-x-12 gap-y-6">
          <Group label="Stream" items={here.stream} title={title} fallback={here.link} gate={gate} />
          <Group label="Rent" items={here.rent} title={title} fallback={here.link} gate={gate} />
          <Group label="Buy" items={here.buy} title={title} fallback={here.link} gate={gate} />
        </div>
      ) : (
        <p className="mt-6 text-base text-ink-soft">Not listed for {REGIONS[region]} right now. Try another country.</p>
      )}

      {authDialog}
    </section>
  )
}