import { useEffect, useRef } from 'react'

// The trailer popup: a dark, blurred page with the YouTube video in the middle.
// The video only exists while the popup is open, so closing it stops the sound.
export default function TrailerDialog({ youtubeKey, title, open, onClose }) {
  const dialog = useRef(null)

  useEffect(() => {
    const el = dialog.current
    if (!el) return
    if (open && !el.open) el.showModal()
    if (!open && el.open) el.close()
  }, [open])

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      // A click on the dark area around the video closes it. Clicks on the video itself do not.
      onClick={(e) => e.target === e.currentTarget && onClose()}
      aria-label={`${title} trailer`}
      className="m-auto max-h-none max-w-none border-0 bg-transparent p-0 backdrop:bg-black/85 backdrop:backdrop-blur-sm"
    >
      {open && (
        <div className="w-[min(1100px,92vw)]">
          <div className="mb-3 flex items-center justify-between gap-4">
            <div className="truncate text-lg font-bold text-white">{title} · Trailer</div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close trailer"
              className="grid h-10 w-10 flex-none cursor-pointer place-items-center rounded-full border-0 bg-white/15 text-xl text-white hover:bg-white/25"
            >
              ✕
            </button>
          </div>
          <div className="aspect-video overflow-hidden rounded-2xl bg-black shadow-[0_24px_80px_rgba(0,0,0,0.7)]">
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${youtubeKey}?autoplay=1&rel=0`}
              title={`${title} trailer`}
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
              className="h-full w-full border-0"
            />
          </div>
          <a
            href={`https://www.youtube.com/watch?v=${youtubeKey}`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-block text-sm text-white/70 hover:text-white"
          >
            Open on YouTube ↗
          </a>
        </div>
      )}
    </dialog>
  )
}