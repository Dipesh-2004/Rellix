import BookmarkButton from '../ui/BookmarkButton.jsx'
import { useApi } from '../../lib/useApi.js'

export default function CollectionCard({ list }) {
  // list.tmdbId is the number of the film whose poster represents this list.
  // Without it (or if loading fails) the gradient stays.
  const { data: movie } = useApi(list.tmdbId ? `/movies/${list.tmdbId}` : null)

  return (
    <article
      className="relative flex h-[475px] w-[374px] flex-none flex-col justify-between overflow-hidden rounded-[22px] border border-line"
      style={{ background: list.bg }}
    >
      {movie?.poster_url && (
        <img src={movie.poster_url} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
      )}
      {/* A dark fade at the bottom keeps the title readable on bright posters */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-bg/95 via-bg/65 to-transparent"
      />

      <div className="relative flex justify-end p-3.5">
        <BookmarkButton label={list.name} initialSaved={list.saved} className="!h-14 !w-14" />
      </div>

      <div className="relative px-7 pb-7">
        <div className="text-[22px] leading-tight text-ink-soft">{list.lead}</div>
        <h3 className="m-0 text-[24px] font-bold leading-tight tracking-[-0.01em]">{list.name}</h3>
        <div className="mt-3 text-base text-ink-soft">{list.films} films</div>
      </div>
    </article>
  )
}