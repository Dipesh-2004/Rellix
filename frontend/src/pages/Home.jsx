import { Link } from 'react-router-dom'
import Hero from '../components/home/Hero.jsx'
import Section from '../components/home/Section.jsx'
import DiaryCard from '../components/diary/DiaryCard.jsx'
import { diaryPreview } from '../data/sample.js'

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
    </>
  )
}