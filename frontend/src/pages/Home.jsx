import { Link } from 'react-router-dom'
import Hero from '../components/home/Hero.jsx'
import Section from '../components/home/Section.jsx'
import DiaryCard from '../components/diary/DiaryCard.jsx'
import MovieCard from '../components/movie/MovieCard.jsx'
import CollectionCard from '../components/lists/CollectionCard.jsx'
import SiteFooter from '../components/layout/SiteFooter.jsx'
import { useApi } from '../lib/useApi.js'
import { curatedLists, diaryPreview } from '../data/sample.js'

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

export default function Home() {
  const { data: trending, error, loading } = useApi('/movies/trending')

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
        id="lists"
        label="Curated watchlists"
        heading="Handpicked for you."
        text="Curated collections from our community and the Reelix team."
        linkTo="/watchlists"
        linkLabel="Browse watchlists"
      >
        {curatedLists.map((list) => (
          <CollectionCard key={list.id} list={list} />
        ))}
      </Section>

      <SiteFooter />
    </>
  )
}