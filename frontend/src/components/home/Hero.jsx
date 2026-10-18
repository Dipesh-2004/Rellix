import SiteHeader from '../layout/SiteHeader.jsx'
import HeroSearch from './HeroSearch.jsx'

export default function Hero() {
  return (
    <div className="relative overflow-hidden">
      {/* Layer 1: the orange glow */}
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(55% 75% at 68% 42%, #E8541E 0%, #9A3216 32%, #3a130a 58%, rgba(11,10,9,0) 78%)',
        }}
      />

      {/* Layer 2: the lens artwork */}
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
        <polygon points="510,400 455,495.3 345,495.3 290,400 345,304.7 455,304.7" strokeOpacity="0.35" />
        <circle cx="400" cy="400" r="46" fill="#0B0A09" fillOpacity="0.55" strokeOpacity="0.4" />
      </svg>

      {/* Layer 3: fades the left side to black so the text is readable */}
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(90deg, #0B0A09 0%, rgba(11,10,9,0.9) 26%, rgba(11,10,9,0) 62%), linear-gradient(0deg, #0B0A09 0%, rgba(11,10,9,0) 20%)',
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
    </div>
  )
}