import { useState } from 'react'
import SiteHeader from '../layout/SiteHeader.jsx'
import HeroSearch from './HeroSearch.jsx'

export default function Hero() {
  // If hero.jpg is missing, the glow and rings stay, so the page never looks broken.
  const [photoOk, setPhotoOk] = useState(true)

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

      {/* Layer 2: the photo on the right side.
          A narrower box (md:w-[58%]) means less zoom. A bigger number zooms in more.
          object-[60%_25%] moves the picture: the first number left/right, the second up/down. */}
      {photoOk ? (
        <img
          src="/hero.jpg"
          alt=""
          aria-hidden="true"
          onError={() => setPhotoOk(false)}
          className="absolute right-0 top-0 h-full w-full object-cover object-[60%_25%] md:w-[58%]"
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
            'linear-gradient(90deg, #0B0A09 0%, #0B0A09 38%, rgba(11,10,9,0.6) 52%, rgba(11,10,9,0.2) 66%, rgba(11,10,9,0) 82%), linear-gradient(0deg, #0B0A09 0%, rgba(11,10,9,0) 22%), linear-gradient(180deg, rgba(11,10,9,0.55) 0%, rgba(11,10,9,0) 24%)',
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