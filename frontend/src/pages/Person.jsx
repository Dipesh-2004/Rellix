import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import SiteHeader from '../components/layout/SiteHeader.jsx'
import SiteFooter from '../components/layout/SiteFooter.jsx'
import { useApi } from '../lib/useApi.js'

const fmt = (iso) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })

function ageText(birthday, deathday) {
  if (!birthday) return null
  const born = new Date(`${birthday}T00:00:00`)
  const end = deathday ? new Date(`${deathday}T00:00:00`) : new Date()
  let age = end.getFullYear() - born.getFullYear()
  const beforeBirthday =
    end.getMonth() < born.getMonth() || (end.getMonth() === born.getMonth() && end.getDate() < born.getDate())
  if (beforeBirthday) age -= 1
  return deathday ? `died aged ${age}` : `${age} years old`
}

function Fact({ label, children }) {
  if (!children) return null
  return (
    <div className="mt-4">
      <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-accent">{label}</div>
      <div className="mt-1 text-[15px] text-ink-soft">{children}</div>
    </div>
  )
}

function FilmRows({ films }) {
  return (
    <ul className="m-0 mt-5 list-none divide-y divide-line rounded-2xl border border-line bg-surface p-0">
      {films.map((f) => (
        <li key={`${f.id}-${f.role}`}>
          <Link to={`/movie/${f.id}`} className="flex items-baseline gap-5 px-5 py-3.5 hover:bg-surface-2">
            <span className="w-12 flex-none text-sm text-muted">{f.year ?? 'TBA'}</span>
            <span className="min-w-0 flex-1">
              <span className="font-semibold">{f.title}</span>
              {f.role && <span className="ml-2 text-sm text-muted">{f.role}</span>}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}

export default function Person() {
  const { id } = useParams()
  const { data: p, error, loading } = useApi(`/people/${id}`)
  const [more, setMore] = useState(false)

  useEffect(() => {
    document.title = p ? `${p.name} | Reelix` : 'Reelix'
  }, [p])

  useEffect(() => setMore(false), [id])

  const bio = p?.biography || ''
  const longBio = bio.length > 700

  return (
    <>
      <SiteHeader />
      <main className="gutter mx-auto max-w-[1100px] pb-20 pt-12 box-content">
        {loading && <p className="text-ink-soft">Loading…</p>}
        {error && (
          <div role="alert">
            <h1 className="m-0 text-4xl font-extrabold">We couldn’t find that person.</h1>
            <p className="mt-3 text-ink-soft">{error.message}</p>
          </div>
        )}

        {p && (
          <>
            <div className="flex flex-wrap items-start gap-12">
              <div className="w-[260px] max-w-full flex-none">
                <div className="aspect-[2/3] overflow-hidden rounded-[18px] border border-line-strong bg-surface-2">
                  {p.profile_url ? (
                    <img src={p.profile_url} alt={p.name} className="h-full w-full object-cover" />
                  ) : (
                    <div className="grid h-full place-items-center text-6xl font-extrabold text-muted">{p.name[0]}</div>
                  )}
                </div>
                <Fact label="Known for">{p.department}</Fact>
                <Fact label="Born">
                  {p.birthday && `${fmt(p.birthday)}`}
                  {p.birthday && <span className="text-muted"> · {ageText(p.birthday, p.deathday)}</span>}
                </Fact>
                <Fact label="Died">{p.deathday && fmt(p.deathday)}</Fact>
                <Fact label="Birthplace">{p.place_of_birth}</Fact>
                <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold">
                  {p.imdb_url && (
                    <a href={p.imdb_url} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">
                      IMDb ↗
                    </a>
                  )}
                  <a href={p.tmdb_url} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">
                    TMDB ↗
                  </a>
                </div>
              </div>

              <div className="min-w-0 max-w-[720px] flex-1 basis-[420px]">
                <h1 className="m-0 text-[clamp(40px,6vw,68px)] font-extrabold leading-[0.98] tracking-[-0.035em]">
                  {p.name}
                </h1>
                {bio ? (
                  <>
                    <p
                      className={`mt-6 whitespace-pre-line text-[17px] leading-[1.65] text-ink-soft ${
                        longBio && !more ? 'line-clamp-[9]' : ''
                      }`}
                    >
                      {bio}
                    </p>
                    {longBio && (
                      <button
                        type="button"
                        onClick={() => setMore((m) => !m)}
                        className="mt-2 cursor-pointer border-0 bg-transparent p-0 text-[15px] font-semibold text-accent"
                      >
                        {more ? 'Show less' : 'Read more'}
                      </button>
                    )}
                  </>
                ) : (
                  <p className="mt-6 text-ink-soft">No biography has been added yet.</p>
                )}
              </div>
            </div>

            {p.known_for.length > 0 && (
              <section className="mt-16" aria-labelledby="known-h">
                <h2 id="known-h" className="m-0 text-[32px] font-extrabold tracking-[-0.025em]">
                  Known for
                </h2>
                <ul className="m-0 mt-6 flex list-none gap-5 overflow-x-auto p-0 pb-3">
                  {p.known_for.map((f) => (
                    <li key={f.id} className="w-[150px] flex-none">
                      <Link
                        to={`/movie/${f.id}`}
                        className="block aspect-[2/3] overflow-hidden rounded-2xl border border-line bg-surface-2"
                      >
                        <img src={f.poster_url} alt={f.title} loading="lazy" className="h-full w-full object-cover" />
                      </Link>
                      <div className="mt-2 text-sm font-semibold leading-snug">{f.title}</div>
                      <div className="text-[13px] text-muted">{f.year}</div>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {p.acting.length > 0 && (
              <section className="mt-14" aria-labelledby="acting-h">
                <h2 id="acting-h" className="m-0 text-[32px] font-extrabold tracking-[-0.025em]">
                  Acting <span className="text-lg font-medium text-muted">{p.acting.length}</span>
                </h2>
                <FilmRows films={p.acting} />
              </section>
            )}

            {p.crew.length > 0 && (
              <section className="mt-14" aria-labelledby="crew-h">
                <h2 id="crew-h" className="m-0 text-[32px] font-extrabold tracking-[-0.025em]">
                  Behind the camera <span className="text-lg font-medium text-muted">{p.crew.length}</span>
                </h2>
                <FilmRows films={p.crew} />
              </section>
            )}
          </>
        )}
      </main>
      <SiteFooter />
    </>
  )
}