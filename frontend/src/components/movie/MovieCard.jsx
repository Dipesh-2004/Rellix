import { Link } from 'react-router-dom'
import BookmarkButton from '../ui/BookmarkButton.jsx'
import StarRating from '../ui/StarRating.jsx'

// Today as "2026-10-25", in the member's own time zone. Used to tell released films from coming ones.
function todayIso() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function shortDate(iso) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

// Poster card. rank shows the large lime number used on the Trending row.
// Works with real data (poster_url, stars) and with the old sample data (bg, rating).
export default function MovieCard({ movie, rank, className = 'w-[220px] flex-none' }) {
  const stars = movie.stars ?? movie.rating
  const isReal = 'poster_url' in movie // real films from the backend always have this key
  const comingSoon = Boolean(movie.release_date) && movie.release_date > todayIso()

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
      <div className="mt-1 flex flex-wrap justify-between gap-x-2 gap-y-1 text-sm">
        {comingSoon ? (
          <span className="font-semibold text-accent">Coming {shortDate(movie.release_date)}</span>
        ) : (
          <>
            <span className="text-muted">{movie.release_date ? shortDate(movie.release_date) : movie.year}</span>
            {stars != null ? <StarRating value={stars} /> : <span className="text-muted">No rating</span>}
          </>
        )}
      </div>
    </article>
  )
}