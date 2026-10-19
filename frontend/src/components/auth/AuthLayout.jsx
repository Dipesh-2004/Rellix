import { Link } from 'react-router-dom'

// glow: a CSS background for the right-hand panel. caption: the big text at the bottom of it.
export default function AuthLayout({ glow, caption, children }) {
  return (
    <div className="flex min-h-screen flex-wrap">
      <div className="flex min-w-0 flex-[1_1_480px] flex-col px-[clamp(1rem,4vw,3.5rem)] pb-14 pt-7">
        <div className="flex items-center justify-between gap-4">
          <Link to="/" className="text-[32px] font-extrabold tracking-[-0.04em] text-accent">
            Reelix
          </Link>
          <Link to="/" className="text-sm font-medium text-ink-soft hover:text-accent">
            Back to Home
          </Link>
        </div>
        <main className="my-auto w-full max-w-[420px] py-12">{children}</main>
      </div>

      <div
        aria-hidden="true"
        className="relative min-h-[420px] min-w-0 flex-[1_1_480px] overflow-hidden"
        style={{ background: glow }}
      >
        <svg
          viewBox="0 0 800 800"
          fill="none"
          stroke="#F2EDE6"
          className="absolute left-1/2 top-[46%] h-auto w-[min(92%,680px)] -translate-x-1/2 -translate-y-1/2"
        >
          <circle cx="400" cy="400" r="380" strokeOpacity="0.10" />
          <circle cx="400" cy="400" r="340" strokeOpacity="0.16" />
          <circle cx="400" cy="400" r="240" strokeOpacity="0.12" />
          <polygon points="510,400 455,495.3 345,495.3 290,400 345,304.7 455,304.7" strokeOpacity="0.35" />
          <circle cx="400" cy="400" r="46" fill="#0B0A09" fillOpacity="0.55" strokeOpacity="0.4" />
        </svg>
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-bg/90 to-transparent px-[clamp(1rem,4vw,3.5rem)] pb-10 pt-[72px]">
          <div className="text-[clamp(28px,3.2vw,40px)] font-extrabold leading-none tracking-[-0.03em]">
            {caption}
          </div>
        </div>
      </div>
    </div>
  )
}