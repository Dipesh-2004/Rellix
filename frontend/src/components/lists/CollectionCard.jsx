import { Link } from 'react-router-dom'
import BookmarkButton from '../ui/BookmarkButton.jsx'

// Curated collection card. The bookmark saves the whole list.
export default function CollectionCard({ list }) {
  return (
    <article
      className="relative flex h-[380px] w-[300px] flex-none flex-col justify-end overflow-hidden rounded-[20px] border border-line"
      style={{ background: list.bg }}
    >
      <BookmarkButton
        label={`${list.lead} ${list.name}`}
        initialSaved={list.saved}
        className="absolute right-2.5 top-2.5"
      />
      <div className="bg-gradient-to-t from-bg/90 via-bg/70 to-transparent px-[22px] pb-[22px] pt-16">
        <div className="text-xl leading-[1.15]">{list.lead}</div>
        <h3 className="m-0 text-[22px] font-extrabold leading-[1.15] tracking-[-0.01em]">
          <Link to={`/lists/${list.id}`} className="hover:text-accent">
            {list.name}
          </Link>
        </h3>
        <div className="mt-2.5 text-sm text-ink-soft">{list.films} films</div>
      </div>
    </article>
  )
}