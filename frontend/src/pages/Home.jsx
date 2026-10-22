import { Link } from 'react-router-dom'
import Hero from '../components/home/Hero.jsx'
import Section from '../components/home/Section.jsx'
import DiaryCard from '../components/diary/DiaryCard.jsx'
import MovieCard from '../components/movie/MovieCard.jsx'
import SiteFooter from '../components/layout/SiteFooter.jsx'
import { useAuth } from '../auth/AuthContext.jsx'
import { useApi } from '../lib/useApi.js'
import { diaryPreview } from '../data/sample.js'

// A grey placeholder card shown while the real films are loading.
function PosterSkeleton() {
  return (
    <div className="w-[220px] flex-none" aria-hidden="true">
      <div className="aspect-[2/3] animate-pulse rounded-2xl border border-line bg-surface-2" />
      <div className="mt-3.5 h-4 w-3/4 animate-pulse rounded bg-surface-2" />
      <div className="mt-2 h-3 w-1/3 animate-pulse rounded bg-surface-2" />
    </div>
  )
}

// "Because you liked A, B and C"
function joinTitles(titles) {
  if (titles.length <= 1) return titles[0] ?? ''
  return `${titles.slice(0, -1).join(', ')} and ${titles[titles.length - 1]}`
}

export default function Home() {
  const { user, loading: authLoading } = useAuth()
  const { data: trending, error, loading } = useApi('/movies/trending')

  // Picks made for this member. Wait until we know who is signed in. The ?u= only makes the
  // address different for each member, so the row reloads when someone signs in or out.
  const { data: picks, error: picksError, loading: picksLoading } = useApi(
    authLoading ? null : `/recommendations?u=${user?.username ?? ''}`,
    { auth: true },
  )

  const personal = Boolean(picks?.personal)
  const picksHeading = personal ? 'Picked for you.' : 'Films worth your time.'
  const picksLabel = personal ? 'For you' : 'Top rated'
  const picksText = personal
    ? `Because you liked ${joinTitles(picks.because)}.`
    : user
      ? 'Rate films 4 stars or more and this row will be picked from your taste.'
      : 'Sign in and rate films you love. We’ll pick new ones for you.'

  return (
    <>
      <Hero />

      <Section
        id="diary"
        label="Your diary"
        heading="Your movie diary, beautifully organized."
        text="Log every film you watch, rate it, write your thoughts, and revisit your journey anytime."
        linkTo="/diary"
        linkLabel="Start your diary"
      >
        {diaryPreview.map((entry) => (
          <DiaryCard key={entry.id} entry={entry} />
        ))}
      </Section>

      <div className="gutter -mt-10 flex justify-center pb-[72px]">
        <Link
          to="/diary"
          className="inline-flex h-14 items-center rounded-full border border-ink/30 px-10 text-base font-semibold hover:text-accent"
        >
          View full diary
        </Link>
      </div>

      <Section
        id="trending"
        label="Trending now"
        heading="What’s trending this week."
        text="Discover what the community is watching and loving right now."
        linkTo="/movies"
        linkLabel="Explore all"
      >
        {loading && Array.from({ length: 6 }, (_, i) => <PosterSkeleton key={i} />)}
        {error && (
          <p role="alert" className="text-sm text-danger">
            Couldn’t load trending films. {error.message}
          </p>
        )}
        {trending?.map((movie, i) => (
          <MovieCard key={movie.id} movie={movie} rank={i + 1} />
        ))}
      </Section>

      <Section
        id="for-you"
        label={picksLabel}
        heading={picksHeading}
        text={picksText}
        linkTo="/movies"
        linkLabel="Browse movies"
      >
        {(authLoading || picksLoading) && !picks && Array.from({ length: 6 }, (_, i) => <PosterSkeleton key={i} />)}
        {picksError && (
          <p role="alert" className="text-sm text-danger">
            Couldn’t load your picks. {picksError.message}
          </p>
        )}
        {picks?.movies.map((movie) => (
          <MovieCard key={movie.id} movie={movie} />
        ))}
      </Section>

      <SiteFooter />
    </>
  )
}