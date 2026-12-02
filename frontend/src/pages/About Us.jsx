import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import SiteHeader from '../components/layout/SiteHeader.jsx'
import SiteFooter from '../components/layout/SiteFooter.jsx'
import { useAuth } from '../auth/AuthContext.jsx'
import { useApi } from '../lib/useApi.js'

// One film poster. If it hasn't loaded yet, a plain dark card stands in.
function Poster({ movie, className = '' }) {
  return (
    <div className={`aspect-[2/3] overflow-hidden rounded-lg border border-line bg-surface-2 ${className}`}>
      {movie?.poster_url && (
        <img src={movie.poster_url} alt="" loading="lazy" className="h-full w-full object-cover" />
      )}
    </div>
  )
}

const features = [
  {
    title: 'Keep a diary',
    text: 'Log every film you watch, with the date. Look back and see what you watched, and when.',
  },
  {
    title: 'Write reviews',
    text: 'Say what you really thought. Other members can like your review and reply to it.',
  },
  {
    title: 'Save for later',
    text: 'Put films on your watchlist so you never forget what you wanted to see.',
  },
  {
    title: 'Make lists',
    text: 'Collect films into lists, like “Rainy Sunday” or “Best of 2026”, and share them.',
  },
  {
    title: 'Follow people',
    text: 'Follow members with good taste and see what they are watching.',
  },
  {
    title: 'Find your next film',
    text: 'Search films and people, watch trailers, and see where a film is streaming.',
  },
]

const steps = [
  ['Sign up', 'Use your email and a 6-digit code we send you, or continue with Google.'],
  ['Log a film', 'Search for a film, then add it to your diary or watchlist.'],
  ['Keep going', 'The more you log and rate, the better your picks get.'],
]

const faqs = [
  [
    'Do I need an account?',
    'You can browse films, cast and trailers without one. To keep a diary, write reviews and read other members’ reviews, you need to sign in.',
  ],
  [
    'Who can see my diary?',
    'You decide. A public profile shows your recent films and reviews. A private profile keeps them hidden from other members.',
  ],
  [
    'Where does the film information come from?',
    'Film details, cast and trailers come from TMDB. Streaming info comes from JustWatch, and IMDb ratings come through OMDb.',
  ],
  [
    'Can I delete my account?',
    'Yes. Open Settings and choose Delete account. Your profile, diary, reviews, lists and follows are removed.',
  ],
]

const primaryButton =
  'inline-flex h-14 items-center rounded-full bg-accent px-8 text-base font-bold text-accent-ink hover:opacity-90'
const secondaryButton =
  'inline-flex h-14 items-center rounded-full border border-ink/30 px-8 text-base font-semibold hover:text-accent'

export default function About() {
  const { user } = useAuth()
  const { data: trending } = useApi('/movies/trending')
  const movies = (trending ?? []).filter((m) => m.poster_url)

  useEffect(() => {
    document.title = 'About | Reelix'
  }, [])

  const startTo = user ? '/diary' : '/signup'
  const startLabel = user ? 'Open your diary' : 'Start your diary'

  // While posters load, show empty cards so the page doesn't jump.
  const row = movies.length > 0 ? movies.slice(0, 8) : Array.from({ length: 8 }, () => null)

  return (
    <>
      <main>
        {/* Top: the same clean glow behind the menu as on the Privacy, Terms and Contact pages.
            The posters start below the menu (top-24), so the menu area stays clear. */}
        <div className="relative overflow-hidden">
          <div
            aria-hidden="true"
            className="absolute inset-0"
            style={{
              background: 'radial-gradient(60% 70% at 50% 0%, rgba(214,242,74,0.14) 0%, rgba(11,10,9,0) 70%)',
            }}
          />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-24 mx-auto flex max-w-[1400px] justify-center gap-3 px-4 opacity-60"
            style={{
              WebkitMaskImage: 'linear-gradient(to bottom, #000 0%, #000 30%, transparent 100%)',
              maskImage: 'linear-gradient(to bottom, #000 0%, #000 30%, transparent 100%)',
            }}
          >
            {row.map((movie, i) => (
              <div
                key={i}
                className={`w-[170px] flex-none ${i > 3 ? 'hidden lg:block' : ''} ${i > 1 ? 'hidden sm:block' : ''} ${
                  i % 2 ? 'mt-10' : ''
                }`}
              >
                <Poster movie={movie} />
              </div>
            ))}
          </div>

          <SiteHeader transparent />

          <div className="gutter relative pb-24 pt-[360px] text-center">
            <h1 className="m-0 mx-auto max-w-[860px] text-[clamp(40px,6.4vw,84px)] font-extrabold leading-[1.02] tracking-[-0.035em]">
              Track the films you watch.
              <br />
              <span className="text-accent">Tell people what’s good.</span>
            </h1>
            <p className="mx-auto mt-7 max-w-[560px] text-xl leading-[1.55] text-ink-soft">
              Reelix is a place to keep a diary of every film you watch, write what you thought, and find something
              great to watch next.
            </p>
            <div className="mt-9 flex flex-wrap justify-center gap-4">
              <Link to={startTo} className={primaryButton}>
                {startLabel}
              </Link>
              <Link to="/movies" className={secondaryButton}>
                Browse films
              </Link>
            </div>
          </div>
        </div>

        {/* What you can do */}
        <section aria-labelledby="do-heading" className="gutter pb-24">
          <h2 id="do-heading" className="m-0 text-center text-[clamp(28px,3.4vw,42px)] font-extrabold tracking-[-0.02em]">
            What you can do on Reelix
          </h2>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f) => (
              <div key={f.title} className="rounded-[20px] border border-line bg-surface p-7">
                <h3 className="m-0 text-xl font-bold tracking-[-0.01em]">{f.title}</h3>
                <p className="mt-3 text-base leading-[1.65] text-ink-soft">{f.text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* How it works: three steps in one bar */}
        <section aria-labelledby="how-heading" className="border-y border-line bg-surface">
          <div className="gutter py-20">
            <h2 id="how-heading" className="m-0 text-center text-[clamp(28px,3.4vw,42px)] font-extrabold tracking-[-0.02em]">
              How it works
            </h2>
            <ol className="m-0 mt-12 grid list-none gap-10 p-0 md:grid-cols-3">
              {steps.map(([title, text], i) => (
                <li key={title} className="text-center">
                  <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-accent text-xl font-extrabold text-accent-ink">
                    {i + 1}
                  </span>
                  <h3 className="m-0 mt-5 text-xl font-bold">{title}</h3>
                  <p className="mx-auto mt-2 max-w-[300px] text-base leading-[1.6] text-ink-soft">{text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Questions */}
        <section aria-labelledby="faq-heading" className="gutter py-24">
          <h2 id="faq-heading" className="m-0 text-center text-[clamp(28px,3.4vw,42px)] font-extrabold tracking-[-0.02em]">
            Questions
          </h2>
          <div className="mx-auto mt-10 flex max-w-[760px] flex-col gap-3">
            {faqs.map(([question, answer]) => (
              <details key={question} className="group rounded-2xl border border-line bg-surface px-6 py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-semibold [&::-webkit-details-marker]:hidden">
                  {question}
                  <span aria-hidden="true" className="text-2xl leading-none text-accent transition-transform group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="mb-0 mt-3 leading-[1.7] text-ink-soft">{answer}</p>
              </details>
            ))}
          </div>
        </section>

        {/* Final call to action */}
        <section className="gutter pb-24">
          <div className="rounded-[28px] bg-accent px-6 py-16 text-center text-accent-ink">
            <h2 className="m-0 text-[clamp(30px,4vw,52px)] font-extrabold leading-[1.05] tracking-[-0.03em]">
              Your next favourite film is waiting.
            </h2>
            <div className="mt-8 flex flex-wrap justify-center gap-4">
              <Link
                to={startTo}
                className="inline-flex h-14 items-center rounded-full bg-accent-ink px-8 text-base font-bold text-accent hover:opacity-90"
              >
                {startLabel}
              </Link>
              <Link
                to="/contact"
                className="inline-flex h-14 items-center rounded-full border border-accent-ink/40 px-8 text-base font-semibold hover:bg-accent-ink/10"
              >
                Contact us
              </Link>
            </div>
          </div>

          <p className="mx-auto mt-10 max-w-[560px] text-center text-sm leading-[1.6] text-muted">
            This product uses the TMDB API but is not endorsed or certified by TMDB. IMDb is a trademark of its owner,
            and Reelix is not affiliated with it. Read our{' '}
            <Link to="/privacy" className="underline hover:text-accent">
              Privacy
            </Link>{' '}
            page.
          </p>
        </section>
      </main>

      <SiteFooter />
    </>
  )
}