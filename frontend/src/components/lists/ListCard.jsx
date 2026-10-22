import { Link } from 'react-router-dom'

function Cover({ covers }) {
  if (covers.length >= 4) {
    return (
      <div className="grid h-full w-full grid-cols-2 grid-rows-2 gap-0.5 bg-bg">
        {covers.slice(0, 4).map((url, i) => (
          <img key={i} src={url} alt="" loading="lazy" className="h-full w-full object-cover" />
        ))}
      </div>
    )
  }
  if (covers.length > 0) {
    return <img src={covers[0]} alt="" loading="lazy" className="h-full w-full object-cover" />
  }
  // An empty list gets a soft placeholder.
  return (
    <div
      aria-hidden="true"
      className="h-full w-full"
      style={{ background: 'radial-gradient(90% 90% at 40% 25%, #3a342e 0%, #1a1714 70%)' }}
    />
  )
}

export default function ListCard({ list, showOwner = true }) {
  return (
    <article>
      <Link
        to={`/lists/${list.id}`}
        aria-label={list.title}
        className="relative block aspect-[4/3] overflow-hidden rounded-2xl border border-line bg-surface-2"
      >
        <Cover covers={list.covers} />
        {!list.is_public && (
          <span className="absolute left-3 top-3 rounded-full bg-bg/80 px-3 py-1 text-xs font-semibold text-ink">
            Private
          </span>
        )}
      </Link>
      <h3 className="m-0 mt-3.5 text-[18px] font-bold leading-snug tracking-[-0.01em]">
        <Link to={`/lists/${list.id}`} className="hover:text-accent">
          {list.title}
        </Link>
      </h3>
      <div className="mt-1 text-sm text-muted">
        {list.film_count} {list.film_count === 1 ? 'film' : 'films'}
        {showOwner && (
          <>
            {' · by '}
            <Link to={`/u/${list.owner_username}`} className="hover:text-accent">
              {list.owner_display_name || `@${list.owner_username}`}
            </Link>
          </>
        )}
      </div>
    </article>
  )
}