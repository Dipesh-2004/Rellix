import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import SiteHeader from '../components/layout/SiteHeader.jsx'
import ListCard from '../components/lists/ListCard.jsx'
import ListFormDialog from '../components/lists/ListFormDialog.jsx'
import { useAuth } from '../auth/AuthContext.jsx'
import { useApi } from '../lib/useApi.js'

const grid = 'm-0 mt-8 grid list-none grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-x-6 gap-y-10 p-0'

function CardSkeleton() {
  return (
    <li aria-hidden="true">
      <div className="aspect-[4/3] animate-pulse rounded-2xl bg-surface-2" />
      <div className="mt-3.5 h-4 w-3/4 animate-pulse rounded bg-surface-2" />
    </li>
  )
}

export default function Lists() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [creating, setCreating] = useState(false)

  const { data: mine, loading: mineLoading } = useApi(user ? '/lists/mine' : null, { auth: true })
  const { data: community, error, loading } = useApi('/lists')

  useEffect(() => {
    document.title = 'Lists | Reelix'
  }, [])

  function create() {
    if (!user) {
      navigate('/signin')
      return
    }
    setCreating(true)
  }

  // Lists from other members. Yours are shown above, so they are left out here.
  const others = community?.filter((l) => l.owner_username !== user?.username)

  return (
    <>
      <SiteHeader />

      <main className="gutter mx-auto max-w-[1280px] pb-20 pt-12 box-content">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-accent">Lists</div>
            <h1 className="m-0 mt-2.5 text-[clamp(36px,5vw,56px)] font-extrabold leading-[1.02] tracking-[-0.03em]">
              Collections of films.
            </h1>
          </div>
          <button
            type="button"
            onClick={create}
            className="h-[52px] cursor-pointer rounded-full border-0 bg-accent px-8 text-base font-bold text-accent-ink"
          >
            Create a list
          </button>
        </div>

        {user && (
          <section aria-labelledby="mine-h" className="mt-14">
            <h2 id="mine-h" className="m-0 text-[28px] font-extrabold tracking-[-0.02em]">
              Your lists
            </h2>
            <ul className={grid} aria-busy={mineLoading}>
              {mineLoading && !mine && Array.from({ length: 3 }, (_, i) => <CardSkeleton key={i} />)}
              {mine?.map((list) => (
                <li key={list.id}>
                  <ListCard list={list} showOwner={false} />
                </li>
              ))}
            </ul>
            {mine?.length === 0 && (
              <p className="mt-6 text-lg text-ink-soft">You haven’t made a list yet. Press “Create a list” to start one.</p>
            )}
          </section>
        )}

        <section aria-labelledby="community-h" className="mt-14">
          <h2 id="community-h" className="m-0 text-[28px] font-extrabold tracking-[-0.02em]">
            From the community
          </h2>
          {error && (
            <p role="alert" className="mt-6 text-danger">
              Couldn’t load lists. {error.message}
            </p>
          )}
          <ul className={grid} aria-busy={loading}>
            {loading && !community && Array.from({ length: 6 }, (_, i) => <CardSkeleton key={i} />)}
            {others?.map((list) => (
              <li key={list.id}>
                <ListCard list={list} />
              </li>
            ))}
          </ul>
          {others?.length === 0 && (
            <p className="mt-6 text-lg text-ink-soft">No public lists from other members yet.</p>
          )}
        </section>
      </main>

      <ListFormDialog
        open={creating}
        onClose={() => setCreating(false)}
        onSaved={(saved) => {
          setCreating(false)
          navigate(`/lists/${saved.id}`)
        }}
      />

      <footer className="gutter flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-line py-6 text-[13px] text-muted">
        <span>This product uses the TMDB API but is not endorsed or certified by TMDB.</span>
        <span className="flex gap-5">
          <Link to="/privacy" className="hover:text-accent">Privacy</Link>
          <Link to="/terms" className="hover:text-accent">Terms</Link>
          <Link to="/contact" className="hover:text-accent">Contact</Link>
        </span>
      </footer>
    </>
  )
}