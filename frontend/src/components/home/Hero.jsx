import { useState } from 'react'
import SiteHeader from '../layout/SiteHeader.jsx'
import HeroSearch from './HeroSearch.jsx'
import StarRating from '../ui/StarRating.jsx'
import { useApi } from '../../lib/useApi.js'

// 1234 -> "1.2K", 2400000 -> "2.4M"
function compact(n) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`
  if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, '')}K`
  return String(n)
}

function Stat({ value, label, children }) {
  return (
    <div className="border-t border-ink/25 pt-4 first:border-t-0 first:pt-0">
      <div className="text-[26px] font-semibold leading-none tracking-[-0.01em]">{value}</div>
      {children}
      <div className="mt-1.5 text-sm text-ink-soft">{label}</div>
    </div>
  )
}

export default function Hero() {
  // If hero.jpg is missing, the glow and rings stay, so the page never looks broken.
  const [photoOk, setPhotoOk] = useState(true)
  const { data: stats } = useApi('/stats')

  return (
    <div className="relative overflow-hidden">
      {/* Layer 1: the orange glow (also the fallback if there is no photo) */}
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(55% 75% at 68% 42%, #E8541E 0%, #9A3216 32%, #3a130a 58%, rgba(11,10,9,0) 78%)',
        }}
      />

      {/* Layer 2: the photo on the right side */}
      {photoOk ? (
        <img
          src="/hero.jpg"
          alt=""
          aria-hidden="true"
          onError={() => setPhotoOk(false)}
          className="absolute right-0 top-0 h-full w-full object-cover object-[70%_30%] md:w-[72%]"
        />
      ) : (
        <svg
          aria-hidden="true"
          viewBox="0 0 800 800"
          fill="none"
          stroke="#F2EDE6"
          className="absolute -right-[6%] top-1/2 h-auto w-[min(72vw,820px)] -translate-y-1/2"
        >
          <circle cx="400" cy="400" r="380" strokeOpacity="0.10" />
          <circle cx="400" cy="400" r="340" strokeOpacity="0.16" />
          <circle cx="400" cy="400" r="240" strokeOpacity="0.12" />
        </svg>
      )}

      {/* Layer 3: fades the photo into black on the left, and a little at the top and bottom,
          so the headline and the menu stay readable */}
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(90deg, #0B0A09 0%, rgba(11,10,9,0.92) 28%, rgba(11,10,9,0.35) 58%, rgba(11,10,9,0) 80%), linear-gradient(0deg, #0B0A09 0%, rgba(11,10,9,0) 22%), linear-gradient(180deg, rgba(11,10,9,0.55) 0%, rgba(11,10,9,0) 24%)',
        }}
      />

      <SiteHeader transparent />

      <div className="gutter relative z-10 flex min-h-[600px] items-end py-16">
        <div className="min-w-0 max-w-[700px]">
          <h1 className="m-0 text-[clamp(48px,7vw,92px)] font-extrabold leading-[0.95] tracking-[-0.035em]">
            <span className="block">Find films.</span>
            <span className="block">Track stories.</span>
            <span className="block text-accent">Love cinema.</span>
          </h1>
          <p className="mt-7 max-w-[380px] text-lg leading-[1.55] text-ink-soft">
            Reelix helps you discover films you’ll love, log what you’ve watched, and build your cinematic journey.
          </p>
          <HeroSearch />
        </div>
      </div>

      {/* Real numbers from the site, large screens only */}
      {stats && (
        <dl aria-label="Reelix in numbers" className="absolute right-[12%] top-[50%] z-10 m-0 hidden w-[210px] flex-col gap-4 lg:flex">
          <Stat value={compact(stats.members)} label={stats.members === 1 ? 'Film lover' : 'Film lovers'} />
          <Stat value={compact(stats.films_logged)} label="Movies logged" />
          <Stat value={stats.average_rating ?? '–'} label="Community rating">
            {stats.average_rating != null && <StarRating value={stats.average_rating} className="mt-2 text-base" />}
          </Stat>
        </dl>
      )}

      {/* The vertical "Scroll to explore" label, large screens only */}
      <a
        href="#diary"
        className="absolute bottom-10 right-10 z-10 hidden items-center gap-4 text-[12px] font-bold uppercase tracking-[0.14em] text-accent [writing-mode:vertical-rl] lg:flex"
      >
        Scroll to explore
        <span aria-hidden="true" className="h-14 w-px bg-accent" />
      </a>
    </div>
  )
}