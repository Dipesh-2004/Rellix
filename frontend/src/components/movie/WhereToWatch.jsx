import { useState } from 'react'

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

function Row({ label, items, link }) {
  if (!items?.length) return null
  return (
    <div>
      <div className="text-sm text-muted">{label}</div>
      <ul className="m-0 mt-2.5 flex list-none flex-wrap gap-3 p-0">
        {items.map((p) => (
          <li key={p.id}>
            <a
              href={link || undefined}
              target="_blank"
              rel="noopener noreferrer"
              title={p.name}
              className="block h-14 w-14 overflow-hidden rounded-xl border border-line bg-surface-2 hover:border-accent"
            >
              {p.logo_url ? (
                <img src={p.logo_url} alt={p.name} loading="lazy" className="h-full w-full object-cover" />
              ) : (
                <span className="grid h-full w-full place-items-center px-1 text-center text-[10px] font-bold">{p.name}</span>
              )}
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default function WhereToWatch({ watch }) {
  const regions = Object.keys(watch || {})
  const [region, setRegion] = useState(() => startRegion(watch || {}))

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
      <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-accent">Where to watch</div>
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-4">
        <h2 id="watch-h" className="m-0 text-[36px] font-extrabold leading-[1.05] tracking-[-0.025em]">
          Watch it now
        </h2>
        <label className="flex items-center gap-2.5 text-sm text-muted">
          Country
          <select
            value={region}
            onChange={(e) => choose(e.target.value)}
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
        <div className="mt-7 flex flex-wrap gap-x-14 gap-y-6">
          <Row label="Stream" items={here.stream} link={here.link} />
          <Row label="Rent" items={here.rent} link={here.link} />
          <Row label="Buy" items={here.buy} link={here.link} />
        </div>
      ) : (
        <p className="mt-6 text-lg text-ink-soft">
          Not listed for {REGIONS[region]} right now. Try another country.
        </p>
      )}
    </section>
  )
}