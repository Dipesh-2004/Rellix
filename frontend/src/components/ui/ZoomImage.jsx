import { useEffect, useRef, useState } from 'react'

// TMDB photos can be asked for in their biggest size. Our own avatars are used as they are.
function biggest(src) {
  return src && src.includes('image.tmdb.org') ? src.replace(/\/t\/p\/[^/]+\//, '/t/p/original/') : src
}

// A picture you can click to see large, over a dimmed page.
export default function ZoomImage({ src, alt = '', className = '', imgClassName = '' }) {
  const dialog = useRef(null)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const el = dialog.current
    if (!el) return
    if (open && !el.open) el.showModal()
    if (!open && el.open) el.close()
  }, [open])

  if (!src) return null

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`View ${alt || 'photo'} larger`}
        className={`block cursor-zoom-in border-0 bg-transparent p-0 ${className}`}
      >
        <img src={src} alt={alt} className={imgClassName} />
      </button>

      <dialog
        ref={dialog}
        onClose={() => setOpen(false)}
        onClick={() => setOpen(false)}
        aria-label={alt || 'Photo'}
        className="m-auto max-h-none max-w-none border-0 bg-transparent p-0 backdrop:bg-black/85 backdrop:backdrop-blur-sm"
      >
        {open && (
          <div className="relative">
            <img
              src={biggest(src)}
              alt={alt}
              // If the big version can't load, show the small one we already have.
              onError={(e) => {
                if (e.currentTarget.src !== src) e.currentTarget.src = src
              }}
              className="block max-h-[92vh] max-w-[92vw] rounded-lg object-contain shadow-[0_24px_80px_rgba(0,0,0,0.7)]"
            />
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close"
              className="absolute right-3 top-3 grid h-10 w-10 cursor-pointer place-items-center rounded-full border-0 bg-black/60 text-xl text-white hover:bg-black/80"
            >
              ✕
            </button>
          </div>
        )}
      </dialog>
    </>
  )
}