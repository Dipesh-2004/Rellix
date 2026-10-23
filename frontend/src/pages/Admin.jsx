import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import SiteHeader from '../components/layout/SiteHeader.jsx'
import { useAuth } from '../auth/AuthContext.jsx'

const REASON_LABELS = {
  spam: 'Spam or advertising',
  abusive: 'Abusive or hateful',
  spoiler: 'Spoilers without a warning',
  other: 'Something else',
}

export default function Admin() {
  const { user, loading: authLoading, authApi } = useAuth()
  const [reports, setReports] = useState(null)
  const [error, setError] = useState(null)
  const [busyId, setBusyId] = useState(null)

  useEffect(() => {
    document.title = 'Reports | Reelix'
  }, [])

  useEffect(() => {
    if (authLoading || !user) return
    let active = true
    authApi('/admin/reports')
      .then((data) => active && setReports(data))
      .catch((err) => active && setError(err))
    return () => {
      active = false
    }
  }, [authLoading, user, authApi])

  async function resolve(report, action) {
    setBusyId(report.id)
    try {
      await authApi(`/admin/reports/${report.id}/resolve`, { method: 'POST', body: { action } })
      // Hiding a review also closes every other report about it, so reload the list.
      const fresh = await authApi('/admin/reports')
      setReports(fresh)
    } catch (err) {
      setError(err)
    } finally {
      setBusyId(null)
    }
  }

  return (
    <>
      <SiteHeader />
      <main className="gutter mx-auto max-w-[900px] pb-20 pt-12 box-content">
        <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-accent">Moderation</div>
        <h1 className="m-0 mt-2.5 text-[clamp(32px,5vw,48px)] font-extrabold leading-[1.02] tracking-[-0.03em]">
          Open reports
        </h1>

        {!authLoading && !user && (
          <p className="mt-8 text-lg text-ink-soft">
            Please <Link to="/signin" className="font-semibold text-accent underline">sign in</Link> first.
          </p>
        )}

        {error && (
          <p role="alert" className="mt-8 text-lg text-danger">
            {error.status === 403 ? 'You don’t have access to this page.' : error.message}
          </p>
        )}

        {reports?.length === 0 && <p className="mt-8 text-lg text-ink-soft">No open reports. All clear.</p>}

        <ul className="m-0 mt-8 flex list-none flex-col gap-5 p-0">
          {reports?.map((report) => (
            <li key={report.id} className="rounded-[20px] border border-line bg-surface p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted">
                <span>
                  <span className="font-semibold text-ink">{REASON_LABELS[report.reason]}</span> · reported by @
                  {report.reporter_username}
                </span>
                <span>{new Date(report.created_at).toLocaleDateString('en-GB')}</span>
              </div>

              <div className="mt-4">
                <Link to={`/movie/${report.tmdb_id}`} className="text-lg font-bold hover:text-accent">
                  {report.title}
                </Link>
                <span className="ml-2 text-sm text-muted">
                  review by{' '}
                  <Link to={`/u/${report.author_username}`} className="hover:text-accent">
                    @{report.author_username}
                  </Link>
                </span>
              </div>

              <p className="mt-3 whitespace-pre-line rounded-xl bg-surface-2 p-4 text-[15px] leading-[1.55] text-ink-soft">
                {report.review}
              </p>

              {report.note && <p className="mt-3 text-sm text-muted">Reporter’s note: {report.note}</p>}

              <div className="mt-5 flex gap-3">
                <button
                  type="button"
                  disabled={busyId === report.id}
                  onClick={() => resolve(report, 'hide')}
                  className="h-11 cursor-pointer rounded-full border-0 bg-accent px-6 font-bold text-accent-ink disabled:opacity-50"
                >
                  Hide review
                </button>
                <button
                  type="button"
                  disabled={busyId === report.id}
                  onClick={() => resolve(report, 'dismiss')}
                  className="h-11 cursor-pointer rounded-full border border-line-strong bg-transparent px-6 font-semibold text-ink disabled:opacity-50"
                >
                  Dismiss
                </button>
              </div>
            </li>
          ))}
        </ul>
      </main>
    </>
  )
}