import { Link } from 'react-router-dom'
import BookmarkButton from '../ui/BookmarkButton.jsx'
import StarRating from '../ui/StarRating.jsx'

// Poster card. rank shows the large lime number used on the Trending row.
// The poster is a gradient for now. It becomes a TMDB image later.
export default function MovieCard({ movie, rank, className = 'w-[220px] flex-none' }) {
  return (
    <article className={className}>
      <div
        className="relative aspect-[2/3] overflow-hidden rounded-2xl border border-line"
        style={{ background: movie.bg }}
      >
        {rank != null && (
          <span className="absolute left-3.5 top-2 text-[46px] font-extrabold leading-[1.2] tracking-[-0.03em] text-accent">
            {String(rank).padStart(2, '0')}
          </span>
        )}
        <BookmarkButton label={movie.title} initialSaved={movie.saved} className="absolute right-2 top-2" />
      </div>
      <h3 className="m-0 mt-3.5 text-[17px] font-semibold">
        <Link to={`/movie/${movie.id}`} className="hover:text-accent">
          {movie.title}
        </Link>
      </h3>
      <div className="mt-1 flex justify-between gap-2 text-sm">
        <span className="text-muted">{movie.year}</span>
        <StarRating value={movie.rating} />
      </div>
    </article>
  )
}