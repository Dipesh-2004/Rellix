import { useState } from 'react'
import SiteHeader from '../layout/SiteHeader.jsx'
import HeroSearch from './HeroSearch.jsx'

// The photo fades to transparent at the bottom, and on bigger screens also on its left side.
// Two fades are combined, so it melts into the page and no hard edge is left.
// To make the bottom fade longer, lower the 55% (for example 40%). Shorter: raise it (70%).
const styles = `
.hero-photo {
  -webkit-mask-image: linear-gradient(to bottom, #000 0%, #000 55%, transparent 100%);
  mask-image: linear-gradient(to bottom, #000 0%, #000 55%, transparent 100%);
}
@media (min-width: 768px) {
  .hero-photo {
    -webkit-mask-image:
      linear-gradient(to right, transparent 0%, rgba(0,0,0,0.5) 18%, #000 42%),
      linear-gradient(to bottom, #000 0%, #000 55%, transparent 100%);
    mask-image:
      linear-gradient(to right, transparent 0%, rgba(0,0,0,0.5) 18%, #000 42%),
      linear-gradient(to bottom, #000 0%, #000 55%, transparent 100%);
    -webkit-mask-composite: source-in;
    mask-composite: intersect;
  }
}
`

export default function Hero() {
  // If hero.jpg is missing, the glow and rings stay, so the page never looks broken.
  const [photoOk, setPhotoOk] = useState(true)

  return (
    <div className="relative overflow-hidden">
      <style>{styles}</style>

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

      {/* Layer 2: the photo. On a phone it fills the hero. On a bigger screen (md:) it sits on the right 58%.
          object-[60%_25%] moves the picture: the first number left/right, the second up/down. */}
      {photoOk ? (
        <img
          src="/hero.jpg"
          alt=""
          aria-hidden="true"
          onError={() => setPhotoOk(false)}
          className="hero-photo absolute right-0 top-0 h-full w-full object-cover object-[60%_25%] md:w-[58%]"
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

      {/* Layer 3a, phones only: one even, light shade so the text stays readable. */}
      <div
        aria-hidden="true"
        className="absolute inset-0 md:hidden"
        style={{
          background:
            'linear-gradient(180deg, rgba(11,10,9,0.5) 0%, rgba(11,10,9,0.38) 35%, rgba(11,10,9,0.62) 100%)',
        }}
      />

      {/* Layer 3b, bigger screens only: shade on the left for the headline, and a little at the top for the menu.
          Nothing is added at the bottom, because the photo fades out by itself. */}
      <div
        aria-hidden="true"
        className="absolute inset-0 hidden md:block"
        style={{
          background:
            'linear-gradient(90deg, rgba(11,10,9,0.95) 0%, rgba(11,10,9,0.7) 30%, rgba(11,10,9,0.25) 52%, rgba(11,10,9,0) 70%), linear-gradient(180deg, rgba(11,10,9,0.55) 0%, rgba(11,10,9,0) 24%)',
        }}
      />

      <SiteHeader transparent />

      <div className="gutter relative z-10 flex min-h-[640px] items-end pb-8 pt-16">
        <div className="min-w-0 max-w-[780px]">
          {/* The headline size is the clamp(...) numbers: smallest, scales with the screen, largest. */}
          <h1 className="m-0 text-[clamp(52px,7.6vw,104px)] font-extrabold leading-[0.95] tracking-[-0.035em]">
            <span className="block">Find films.</span>
            <span className="block">Track stories.</span>
            <span className="block text-accent">Love cinema.</span>
          </h1>
          <p className="mt-8 max-w-[470px] text-xl leading-[1.55] text-ink-soft">
            Reelix helps you discover films you’ll love, log what you’ve watched, and build your cinematic journey.
          </p>
          <HeroSearch />
        </div>
      </div>
    </div>
  )
}