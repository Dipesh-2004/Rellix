import { Link } from 'react-router-dom'
import BookmarkButton from '../ui/BookmarkButton.jsx'
import StarRating from '../ui/StarRating.jsx'

// Poster card. rank shows the large lime number used on the Trending row.
// Works with real data (poster_url, stars) and with the old sample data (bg, rating).
export default function MovieCard({ movie, rank, className = 'w-[220px] flex-none' }) {
  const stars = movie.stars ?? movie.rating
  const isReal = 'poster_url' in movie // real films from the backend always have this key

  return (
    <article className={className}>
      <div
        className="relative aspect-[2/3] overflow-hidden rounded-2xl border border-line bg-surface-2"
        style={movie.poster_url ? undefined : { background: movie.bg }}
      >
        {movie.poster_url && (
          <img src={movie.poster_url} alt="" loading="lazy" className="h-full w-full object-cover" />
        )}
        {rank != null && (
          <>
            <div aria-hidden="true" className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-bg/75 to-transparent" />
            <span className="absolute left-3.5 top-2 text-[46px] font-extrabold leading-[1.2] tracking-[-0.03em] text-accent">
              {String(rank).padStart(2, '0')}
            </span>
          </>
        )}
        <BookmarkButton
          movie={isReal ? movie : undefined}
          label={movie.title}
          initialSaved={movie.saved}
          className="absolute right-2 top-2"
        />
      </div>
      <h3 className="m-0 mt-3.5 text-[17px] font-semibold">
        <Link to={`/movie/${movie.id}`} className="hover:text-accent">
          {movie.title}
        </Link>
      </h3>
      <div className="mt-1 flex justify-between gap-2 text-sm">
        <span className="text-muted">{movie.year}</span>
        {stars != null ? <StarRating value={stars} /> : <span className="text-muted">No rating</span>}
      </div>
    </article>
  )
}