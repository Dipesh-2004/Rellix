// Read-only star rating with half-star support. value is 0 to 5 in steps of 0.5.
// Stars are switched off on the site for now. Set SHOW_STARS to true to bring them back everywhere at once.
const SHOW_STARS = false

export default function StarRating({ value, className = '' }) {
  if (!SHOW_STARS) return null

  const full = Math.floor(value)
  const half = value % 1 !== 0
  const empty = 5 - full - (half ? 1 : 0)

  return (
    <span
      role="img"
      aria-label={`${value} out of 5`}
      className={`inline-flex items-center tracking-[0.1em] text-accent ${className}`}
    >
      {'★'.repeat(full)}
      {half && (
        <span className="relative inline-block text-line">
          ★
          <span className="absolute left-0 top-0 w-1/2 overflow-hidden text-accent">★</span>
        </span>
      )}
      {empty > 0 && <span className="text-line">{'★'.repeat(empty)}</span>}
    </span>
  )
}