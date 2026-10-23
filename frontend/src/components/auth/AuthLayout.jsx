import { useState } from 'react'
import { Link } from 'react-router-dom'

// The page frame for Sign in, Sign up and Reset password: the form on the left,
// a photo on the right.
//   glow  a soft colour behind the photo. It shows if the photo can't load.
//   photo the picture on the right. Put your own file in the "public" folder to change it.
export default function AuthLayout({ glow, photo = '/hero.jpg', children }) {
  const [photoFailed, setPhotoFailed] = useState(false)

  return (
    <div className="grid min-h-screen grid-cols-1 bg-bg text-ink lg:grid-cols-2">
      {/* Left: logo and the form */}
      <div className="flex min-h-screen flex-col px-6 py-8 sm:px-[53px]">
        <header>
          <Link to="/" aria-label="Reelix home" className="text-[34px] font-extrabold leading-none tracking-[-0.04em] text-accent">
            Reelix
          </Link>
        </header>

        <main className="flex flex-1 items-center py-10">
          <div className="w-full max-w-[525px]">{children}</div>
        </main>
      </div>

      {/* Right: the photo. Hidden on small screens, where the form needs the room. */}
      <aside aria-hidden="true" className="relative hidden overflow-hidden lg:block" style={{ background: glow }}>
        {!photoFailed && (
          <img
            src={photo}
            alt=""
            onError={() => setPhotoFailed(true)}
            className="absolute inset-0 h-full w-full object-cover object-[70%_30%]"
          />
        )}

        {/* Soft fades: the left edge blends the photo into the page, the bottom and top give depth */}
        <div className="absolute inset-y-0 left-0 w-2/5 bg-[linear-gradient(90deg,#0B0A09_0%,rgba(11,10,9,0.6)_45%,rgba(11,10,9,0)_100%)]" />
        <div className="absolute inset-x-0 bottom-0 h-1/3 bg-[linear-gradient(0deg,rgba(11,10,9,0.7)_0%,rgba(11,10,9,0)_100%)]" />
        <div className="absolute inset-x-0 top-0 h-1/5 bg-[linear-gradient(180deg,rgba(11,10,9,0.35)_0%,rgba(11,10,9,0)_100%)]" />
      </aside>
    </div>
  )
}