import StarRating from '../ui/StarRating.jsx'

export default function DiaryCard({ entry }) {
  return (
    <article
      className="flex h-[400px] w-[300px] flex-none flex-col justify-between overflow-hidden rounded-[22px] border border-line"
      style={{ background: entry.bg }}
    >
      <div className="flex justify-between px-[22px] py-5 text-[13px] font-semibold tracking-[0.04em] text-[#e9e3d9]">
        <span>{entry.date}</span>
        <span>{entry.year}</span>
      </div>
      <div className="bg-gradient-to-t from-bg/95 via-bg/80 to-transparent px-[22px] pb-5 pt-14">
        <h3 className="m-0 text-[22px] font-bold tracking-[-0.01em]">{entry.title}</h3>
        <StarRating value={entry.rating} className="mt-1.5 text-[19px]" />
        <div className="mt-3.5 flex items-center justify-between gap-3">
          <span className="text-[15px] text-[#e9e3d9]">“{entry.quote}”</span>
          <button
            type="button"
            aria-label={`More options for ${entry.title}`}
            className="h-11 w-11 flex-none cursor-pointer border-0 bg-transparent text-[22px] tracking-[2px] text-ink"
          >
            ···
          </button>
        </div>
      </div>
    </article>
  )
}