import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import SiteHeader from '../components/layout/SiteHeader.jsx'
import SiteFooter from '../components/layout/SiteFooter.jsx'
import { useAuth } from '../auth/AuthContext.jsx'
import { useApi } from '../lib/useApi.js'

// The film strip's movement and its little sprocket holes. Movement stops for people who turned animations off.
const styles = `
@keyframes reelix-strip { from { transform: translateX(0); } to { transform: translateX(-50%); } }
.strip-track { animation: reelix-strip 70s linear infinite; }
.strip-track:hover { animation-play-state: paused; }
.strip-holes { height: 12px; background: repeating-linear-gradient(90deg, #2a2723 0 16px, transparent 16px 30px); }
@media (prefers-reduced-motion: reduce) { .strip-track { animation: none; } }
`

// One film poster. If the poster hasn't loaded, a plain dark card stands in for it.
function Poster({ movie, className = '' }) {
  return (
    <div className={`aspect-[2/3] overflow-hidden rounded-xl border border-line bg-surface-2 ${className}`}>
      {movie?.poster_url && (
        <img src={movie.poster_url} alt="" loading="lazy" className="h-full w-full object-cover" />
      )}
    </div>
  )
}

// A strip of posters that slowly slides past, like film in a projector.
function FilmStrip({ movies }) {
  const row = movies.length > 0 ? movies : Array.from({ length: 10 }, () => null)
  const items = [...row, ...row] // twice, so the loop has no gap

  return (
    <div aria-hidden="true" className="mt-16 overflow-hidden border-y border-line bg-[#12110f]">
      <div className="strip-holes" />
      <div className="strip-track flex w-max py-3">
        {items.map((movie, i) => (
          <div key={i} className="mr-3 w-[150px] flex-none">
            <Poster movie={movie} />
          </div>
        ))}
      </div>
      <div className="strip-holes" />
    </div>
  )
}

// A small orange-lime label above a heading.
function Label({ children }) {
  return <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-accent">{children}</div>
}

// One "scene": a number, a big headline, a short line, and a picture on the other side.
function Scene({ number, title, text, flip, children }) {
  return (
    <section
      className={`gutter flex flex-wrap items-center gap-x-16 gap-y-10 py-20 ${flip ? 'flex-row-reverse' : ''}`}
    >
      <div className="min-w-0 flex-[1_1_340px]">
        <Label>Scene {number}</Label>
        <h2 className="m-0 mt-4 text-[clamp(34px,4.6vw,60px)] font-extrabold leading-[1.02] tracking-[-0.03em]">
          {title}
        </h2>
        <p className="mt-5 max-w-[440px] text-lg leading-[1.6] text-ink-soft">{text}</p>
      </div>
      <div className="flex min-w-0 flex-[1_1_380px] justify-center">{children}</div>
    </section>
  )
}

function FloatingTag({ className = '', children }) {
  return (
    <span
      className={`absolute rounded-full border border-line-strong bg-surface px-4 py-2 text-sm font-semibold text-ink shadow-lg ${className}`}
    >
      {children}
    </span>
  )
}

// Scene 1: a cinema ticket for a film you logged.
function TicketVisual({ movie }) {
  const today = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
  // Round notches cut out of the two sides, where a ticket would tear.
  const notches =
    'radial-gradient(circle 14px at 0 68%, #0000 97%, #000) left / 51% 100% no-repeat, radial-gradient(circle 14px at 100% 68%, #0000 97%, #000) right / 51% 100% no-repeat'

  return (
    <div className="relative w-[min(100%,340px)] -rotate-3">
      <div className="bg-accent text-accent-ink" style={{ WebkitMask: notches, mask: notches, borderRadius: 20 }}>
        <div className="h-[190px] p-5">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.14em]">
            <span>Admit one</span>
            <span>Sample entry</span>
          </div>
          <div className="mt-4 flex gap-4">
            <div className="w-[84px] flex-none">
              <Poster movie={movie} />
            </div>
            <div className="min-w-0">
              <div className="text-[22px] font-extrabold leading-tight tracking-[-0.02em]">
                {movie?.title ?? 'Your next film'}
              </div>
              <div className="mt-2 text-sm opacity-70">Watched {today}</div>
            </div>
          </div>
        </div>
        <div className="mx-5 border-t-2 border-dashed border-accent-ink/30" />
        <div className="flex h-[90px] items-center justify-between px-5 text-sm font-semibold">
          <span>Seat: your sofa</span>
          <span>Added to diary</span>
        </div>
      </div>
      <FloatingTag className="-right-4 -top-5 rotate-6">+ Watchlist</FloatingTag>
    </div>
  )
}

const iconProps = {
  width: 18,
  height: 18,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
}

// Scene 2: the review box, with room for your own words.
function ReviewVisual({ movie }) {
  return (
    <div className="relative w-[min(100%,420px)]">
      <div className="rounded-[24px] border border-line bg-surface p-6">
        <div className="flex items-center gap-4">
          <div className="w-[64px] flex-none">
            <Poster movie={movie} />
          </div>
          <div className="min-w-0">
            <div className="text-lg font-bold">{movie?.title ?? 'A film you loved'}</div>
            <div className="text-sm text-muted">Your review</div>
          </div>
        </div>
        <div className="mt-5 rounded-2xl border border-dashed border-line-strong bg-surface-2 p-4 text-[15px] leading-[1.6] text-muted">
          Write what you felt, not just a number…
        </div>
        <div className="mt-5 flex items-center gap-6 text-sm text-ink-soft">
          <span className="inline-flex items-center gap-2">
            <svg {...iconProps}>
              <path d="M12 21s-7-4.6-9.3-9.1C1.1 8.7 2.7 5 6.2 5c2 0 3.2 1.1 3.8 2 .6-.9 1.8-2 3.8-2 3.5 0 5.1 3.7 3.5 6.9C19 16.4 12 21 12 21z" />
            </svg>
            Like
          </span>
          <span className="inline-flex items-center gap-2">
            <svg {...iconProps}>
              <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" />
            </svg>
            Comment
          </span>
        </div>
      </div>
      <FloatingTag className="-right-3 -top-5 -rotate-3 !bg-accent !text-accent-ink">Spoiler-free zone</FloatingTag>
    </div>
  )
}

// Scene 3: three posters fanned out, with the ways to watch.
function DiscoverVisual({ movies }) {
  const spots = [
    { left: 0, top: 36, rotate: -9 },
    { left: 86, top: 0, rotate: 0 },
    { left: 172, top: 36, rotate: 9 },
  ]
  return (
    <div className="relative h-[400px] w-[320px]">
      {spots.map((s, i) => (
        <div
          key={i}
          className="absolute w-[148px] shadow-2xl"
          style={{ left: s.left, top: s.top, transform: `rotate(${s.rotate}deg)`, zIndex: i === 1 ? 2 : 1 }}
        >
          <Poster movie={movies[i]} />
        </div>
      ))}
      <div className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-2 text-sm">
        <span className="text-muted">Where to watch:</span>
        {['Stream', 'Rent', 'Buy'].map((t) => (
          <span key={t} className="rounded-full border border-line-strong bg-surface px-3 py-1 font-semibold text-ink">
            {t}
          </span>
        ))}
      </div>
    </div>
  )
}

// Scene 4: a list shown as a collage of posters.
function ListVisual({ movies }) {
  return (
    <div className="w-[min(100%,380px)] rounded-[24px] border border-line bg-surface p-4">
      <div className="grid grid-cols-3 gap-2">
        {Array.from({ length: 6 }, (_, i) => (
          <Poster key={i} movie={movies[i]} className="!rounded-lg" />
        ))}
      </div>
      <div className="mt-4 px-1 pb-1">
        <div className="text-lg font-bold">Rainy Sunday films</div>
        <div className="text-sm text-muted">Example list · 6 films</div>
      </div>
    </div>
  )
}

const steps = [
  {
    title: 'Create your account',
    text: 'Sign up with your email and confirm it with a 6-digit code we send you, or continue with Google.',
  },
  {
    title: 'Find a film',
    text: 'Search for a film or a person, or browse what’s trending. A film’s page shows its cast, trailer and where to watch it.',
  },
  {
    title: 'Log it',
    text: 'Add it to your diary with the date you watched it, a rating and a short review. Or save it to your watchlist for later.',
  },
  {
    title: 'Discover more',
    text: 'Follow members, read their reviews, build lists, and get picks based on the films you rate highly.',
  },
]

const faqs = [
  [
    'Do I need an account?',
    'You can browse films, cast and trailers without one. You need an account to keep a diary, write reviews, and read other members’ reviews.',
  ],
  [
    'Who can see my diary?',
    'You choose. A public profile shows your recent films and reviews. A private profile hides your diary and reviews from other members.',
  ],
  [
    'Where does the film information come from?',
    'Film details, cast and trailers come from TMDB. Streaming availability comes from JustWatch, and IMDb ratings come through OMDb.',
  ],
  [
    'How are the picks chosen for me?',
    'When you rate films highly, Reelix picks more films like them. Until you have rated some, it shows the top rated films.',
  ],
  [
    'Can I delete my account?',
    'Yes. Open Settings and choose Delete account. Your profile, diary, reviews, lists and follows are removed.',
  ],
]

const credits = [
  ['Starring', 'Every film you have ever watched'],
  ['Written by', 'You, one review at a time'],
  ['Film data', 'TMDB'],
  ['Where to watch', 'JustWatch'],
  ['IMDb ratings', 'OMDb'],
  ['Produced by', 'An independent project, still growing'],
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

  return (
    <>
      <style>{styles}</style>
      <SiteHeader />

      <main>
        {/* The opening */}
        <div className="relative overflow-hidden">
          <div
            aria-hidden="true"
            className="absolute inset-0"
            style={{
              background: 'radial-gradient(60% 55% at 50% 0%, rgba(214,242,74,0.16) 0%, rgba(11,10,9,0) 70%)',
            }}
          />
          <div className="gutter relative pt-16">
            <Label>About Reelix</Label>
            <h1 className="m-0 mt-5 max-w-[900px] text-[clamp(44px,7vw,92px)] font-extrabold leading-[0.98] tracking-[-0.035em]">
              Every film you watch is a <span className="text-accent">frame in your story.</span>
            </h1>
            <p className="mt-7 max-w-[560px] text-xl leading-[1.55] text-ink-soft">
              Reelix is a movie diary and discovery site. Keep a record of every film you watch, say what you thought
              about it, and find what to watch next.
            </p>
            <div className="mt-9 flex flex-wrap gap-4">
              <Link to={startTo} className={primaryButton}>
                {startLabel}
              </Link>
              <Link to="/movies" className={secondaryButton}>
                Browse films
              </Link>
            </div>
          </div>
          <FilmStrip movies={movies} />
        </div>

        {/* What it is, in plain words */}
        <section aria-labelledby="what-heading" className="gutter py-20">
          <div className="flex flex-wrap gap-x-16 gap-y-8">
            <div className="min-w-0 flex-[1_1_340px]">
              <Label>What is Reelix?</Label>
              <h2
                id="what-heading"
                className="m-0 mt-4 text-[clamp(32px,4.2vw,52px)] font-extrabold leading-[1.05] tracking-[-0.03em]"
              >
                A diary for every film you watch.
              </h2>
            </div>
            <div className="flex min-w-0 flex-[1_1_420px] flex-col gap-5 text-lg leading-[1.7] text-ink-soft">
              <p className="m-0">
                Reelix is a website where you keep track of the films you watch. You write down what you thought, save
                films for later, make lists, and follow other people to see what they are watching.
              </p>
              <p className="m-0">
                It’s for anyone who has watched a great film and forgotten its name a month later, or who wants a
                better way to decide what to watch tonight.
              </p>
            </div>
          </div>
        </section>

        {/* The scenes: what you can do */}
        <Scene
          number="01"
          title="Log every film you watch."
          text="Add a film to your diary in a few taps, with the date you saw it. Over time it becomes the story of what you watched, and when."
        >
          <TicketVisual movie={movies[0]} />
        </Scene>

        <Scene
          number="02"
          title="Say what you thought."
          text="A short note beats a number. Write your thoughts, read other members’ reviews, and talk back with likes and comments."
          flip
        >
          <ReviewVisual movie={movies[1]} />
        </Scene>

        <Scene
          number="03"
          title="Find what to watch next."
          text="Search films and people, see the cast and the trailer, and find out where a film is streaming. Rate a few you love, and we pick more like them."
        >
          <DiscoverVisual movies={movies.slice(2, 5)} />
        </Scene>

        <Scene
          number="04"
          title="Build lists worth sharing."
          text="Keep a watchlist for later, or make a list for any mood and share it. Follow members with good taste and see what they’re watching."
          flip
        >
          <ListVisual movies={movies.slice(5, 11)} />
        </Scene>

        {/* How it works */}
        <section aria-labelledby="how-heading" className="gutter py-20">
          <Label>How it works</Label>
          <h2
            id="how-heading"
            className="m-0 mt-4 max-w-[760px] text-[clamp(32px,4.2vw,52px)] font-extrabold leading-[1.05] tracking-[-0.03em]"
          >
            From your first film to your own film diary, in four steps.
          </h2>
          <ol className="m-0 mt-10 grid list-none gap-5 p-0 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step, i) => (
              <li key={step.title} className="rounded-[22px] border border-line bg-surface p-6">
                <span className="grid h-11 w-11 place-items-center rounded-full bg-accent text-lg font-extrabold text-accent-ink">
                  {i + 1}
                </span>
                <h3 className="m-0 mt-5 text-xl font-bold tracking-[-0.01em]">{step.title}</h3>
                <p className="mt-3 text-[15px] leading-[1.6] text-ink-soft">{step.text}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Questions people ask */}
        <section aria-labelledby="faq-heading" className="gutter pb-20">
          <Label>Questions</Label>
          <h2
            id="faq-heading"
            className="m-0 mt-4 text-[clamp(32px,4.2vw,52px)] font-extrabold leading-[1.05] tracking-[-0.03em]"
          >
            Good to know.
          </h2>
          <div className="mt-8 flex max-w-[820px] flex-col gap-3">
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

        {/* End credits */}
        <section className="gutter py-24 text-center">
          <Label>End credits</Label>
          <div className="mx-auto mt-10 flex max-w-[560px] flex-col gap-7">
            {credits.map(([role, who]) => (
              <div key={role}>
                <div className="text-xs font-bold uppercase tracking-[0.18em] text-muted">{role}</div>
                <div className="mt-1 text-xl font-semibold text-ink">{who}</div>
              </div>
            ))}
          </div>

          <p className="mx-auto mt-14 max-w-[520px] text-sm leading-[1.6] text-muted">
            This product uses the TMDB API but is not endorsed or certified by TMDB. IMDb is a trademark of its owner,
            and Reelix is not affiliated with it.
          </p>

          <div className="mt-10 flex flex-wrap justify-center gap-4">
            <Link to={startTo} className={primaryButton}>
              {startLabel}
            </Link>
            <Link to="/contact" className={secondaryButton}>
              Contact
            </Link>
          </div>
          <p className="mt-6 text-sm text-muted">
            See how we handle your information on the{' '}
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