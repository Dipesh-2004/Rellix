import { Link } from 'react-router-dom'
import Hero from '../components/home/Hero.jsx'
import Section from '../components/home/Section.jsx'
import DiaryCard from '../components/diary/DiaryCard.jsx'
import MovieCard from '../components/movie/MovieCard.jsx'
import CollectionCard from '../components/lists/CollectionCard.jsx'
import SiteFooter from '../components/layout/SiteFooter.jsx'
import { curatedLists, diaryPreview, trending } from '../data/sample.js'

export default function Home() {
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
        {trending.map((movie, i) => (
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