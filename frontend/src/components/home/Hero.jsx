import { useState } from 'react'
import SiteHeader from '../layout/SiteHeader.jsx'
import HeroSearch from './HeroSearch.jsx'

export default function Hero() {
  // If hero.jpg is missing, the glow and rings stay, so the page never looks broken.
  const [photoOk, setPhotoOk] = useState(true)

  return (
    <div className="relative overflow-hidden">
      {/* Layer 1: a soft orange glow behind the photo (also the fallback if there is no photo).
          To make it weaker, lower the 0.28 and 0.12 numbers. To remove it, set them to 0. */}
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(38% 60% at 82% 40%, rgba(232,84,30,0.28) 0%, rgba(154,50,22,0.12) 45%, rgba(11,10,9,0) 75%)',
        }}
      />

      {/* Layer 2: the photo on the right side.
          A narrower box (md:w-[58%]) means less zoom. A bigger number zooms in more.
          object-[60%_25%] moves the picture: the first number left/right, the second up/down.
          The mask fades the photo's left side to nothing, so there is no hard edge. */}
      {photoOk ? (
        <img
          src="/hero.jpg"
          alt=""
          aria-hidden="true"
          onError={() => setPhotoOk(false)}
          className="absolute right-0 top-0 h-full w-full object-cover object-[60%_25%] md:w-[58%] [-webkit-mask-image:linear-gradient(to_right,transparent_0%,rgba(0,0,0,0.5)_18%,black_42%)] [mask-image:linear-gradient(to_right,transparent_0%,rgba(0,0,0,0.5)_18%,black_42%)]"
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

      {/* Layer 3: a soft shade on the left so the headline stays readable,
          and a little at the top and bottom for the menu and the next section */}
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(90deg, rgba(11,10,9,0.95) 0%, rgba(11,10,9,0.7) 30%, rgba(11,10,9,0.25) 52%, rgba(11,10,9,0) 70%), linear-gradient(0deg, #0B0A09 0%, rgba(11,10,9,0) 22%), linear-gradient(180deg, rgba(11,10,9,0.55) 0%, rgba(11,10,9,0) 24%)',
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