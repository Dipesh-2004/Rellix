import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import SiteHeader from '../components/layout/SiteHeader.jsx'
import { useAuth } from '../auth/AuthContext.jsx'

const REASON_LABELS = {
  spam: 'Spam or advertising',
  abusive: 'Abusive or hateful',
  spoiler: 'Spoilers without a warning',
  other: 'Something else',
}

const fmtDate = (iso) =>
  iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '–'

const fmtTime = (iso) =>
  iso
    ? new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    : 'Never'

const errorText = (err) =>
  err.status === 403 ? 'You don’t have permission to do this.' : err.status === 401 ? 'Your session ended. Please sign in again.' : err.message

// Load something from the admin part of the backend. reload() fetches it again.
function useAdminData(path) {
  const { authApi } = useAuth()
  const [state, setState] = useState({ data: null, error: null, loading: true })
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let active = true
    setState((s) => ({ ...s, loading: true, error: null }))
    authApi(path)
      .then((data) => active && setState({ data, error: null, loading: false }))
      .catch((error) => active && setState({ data: null, error, loading: false }))
    return () => {
      active = false
    }
  }, [authApi, path, version])

  return { ...state, reload: () => setVersion((v) => v + 1) }
}

function ErrorLine({ error }) {
  if (!error) return null
  return (
    <p role="alert" className="mt-6 text-danger">
      {errorText(error)}
    </p>
  )
}

function Stat({ label, value, highlight }) {
  return (
    <div className="rounded-[20px] border border-line bg-surface p-6">
      <div className={`text-[40px] font-extrabold leading-none tracking-[-0.03em] ${highlight ? 'text-accent' : ''}`}>
        {value}
      </div>
      <div className="mt-2 text-sm text-muted">{label}</div>
    </div>
  )
}

function StatusBadge({ status }) {
  const style =
    status === 'active'
      ? 'border-line-strong text-ink-soft'
      : status === 'suspended'
        ? 'border-danger text-danger'
        : 'border-line text-muted'
  return <span className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-semibold ${style}`}>{status}</span>
}

/* ---------- Overview ---------- */

function Overview({ goTo }) {
  const { data, error } = useAdminData('/admin/overview')
  return (
    <>
      <ErrorLine error={error} />
      {data && (
        <div className="mt-8 grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4">
          <Stat label="Members" value={data.members} />
          <Stat label="New today" value={data.new_today} highlight={data.new_today > 0} />
          <Stat label="New this week" value={data.new_week} />
          <Stat label="Suspended" value={data.suspended} />
          <Stat label="Films logged" value={data.films} />
          <Stat label="Reviews written" value={data.reviews} />
          <button
            type="button"
            onClick={() => goTo('reports')}
            className="cursor-pointer rounded-[20px] border border-line bg-surface p-6 text-left hover:border-accent"
          >
            <div className={`text-[40px] font-extrabold leading-none tracking-[-0.03em] ${data.open_reports > 0 ? 'text-accent' : ''}`}>
              {data.open_reports}
            </div>
            <div className="mt-2 text-sm text-muted">Open reports. Open them →</div>
          </button>
        </div>
      )}
    </>
  )
}

/* ---------- Visitors (admins only) ---------- */

function Visitors({ onOpenMember }) {
  const { data, error } = useAdminData('/admin/visits')
  return (
    <>
      <ErrorLine error={error} />
      {data && (
        <>
          <div className="mt-8 grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4">
            <Stat label="Visitors today" value={data.today.visitors} highlight={data.today.visitors > 0} />
            <Stat label="Members today" value={data.today.members} />
            <Stat label="Guests today" value={data.today.anonymous} />
            <Stat label="Page views today" value={data.today.page_views} />
            <Stat label="Visitors, last 7 days" value={data.week.visitors} />
            <Stat label="Visitors, last 30 days" value={data.month.visitors} />
          </div>
          <p className="mt-4 max-w-[640px] text-sm text-muted">
            Days follow Nepal time. A guest is a browser that wasn’t signed in, counted by a random number kept in that
            browser, so one person on two devices counts twice.
          </p>

          <h3 className="m-0 mt-12 text-[24px] font-extrabold tracking-[-0.02em]">Last 14 days</h3>
          <div className="mt-4 overflow-x-auto rounded-[20px] border border-line">
            <table className="w-full min-w-[480px] border-collapse text-left text-[15px]">
              <thead>
                <tr className="border-b border-line text-xs uppercase tracking-[0.08em] text-muted">
                  <th className="px-4 py-3 font-semibold">Day</th>
                  <th className="px-4 py-3 font-semibold">Visitors</th>
                  <th className="px-4 py-3 font-semibold">Members</th>
                  <th className="px-4 py-3 font-semibold">Page views</th>
                </tr>
              </thead>
              <tbody>
                {data.daily.map((d) => (
                  <tr key={d.day} className="border-b border-line last:border-b-0">
                    <td className="px-4 py-3 text-ink-soft">{fmtDate(d.day)}</td>
                    <td className="px-4 py-3 font-semibold">{d.visitors}</td>
                    <td className="px-4 py-3">{d.members}</td>
                    <td className="px-4 py-3">{d.page_views}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h3 className="m-0 mt-12 text-[24px] font-extrabold tracking-[-0.02em]">Members who visited, last 7 days</h3>
          {data.members.length === 0 && <p className="mt-4 text-ink-soft">No signed-in visits yet.</p>}
          {data.members.length > 0 && (
            <div className="mt-4 overflow-x-auto rounded-[20px] border border-line">
              <table className="w-full min-w-[560px] border-collapse text-left text-[15px]">
                <thead>
                  <tr className="border-b border-line text-xs uppercase tracking-[0.08em] text-muted">
                    <th className="px-4 py-3 font-semibold">Member</th>
                    <th className="px-4 py-3 font-semibold">Last seen</th>
                    <th className="px-4 py-3 font-semibold">Days visited</th>
                    <th className="px-4 py-3 font-semibold">Page views</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody>
                  {data.members.map((m) => (
                    <tr key={m.id} className="border-b border-line last:border-b-0">
                      <td className="px-4 py-3">
                        <div className="font-semibold">{m.display_name || m.username}</div>
                        <div className="text-sm text-muted">{m.username}</div>
                      </td>
                      <td className="px-4 py-3 text-ink-soft">{fmtTime(m.last_seen_at)}</td>
                      <td className="px-4 py-3">{m.days}</td>
                      <td className="px-4 py-3">{m.page_views}</td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => onOpenMember(m.username)}
                          className="h-9 cursor-pointer rounded-full border border-line-strong bg-transparent px-4 text-sm font-semibold text-ink hover:text-accent"
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </>
  )
}

/* ---------- Members ---------- */

function Members({ onOpen }) {
  const [text, setText] = useState('')
  const [q, setQ] = useState('')
  const [page, setPage] = useState(1)

  // Search a moment after you stop typing.
  useEffect(() => {
    const t = setTimeout(() => {
      setQ(text.trim())
      setPage(1)
    }, 300)
    return () => clearTimeout(t)
  }, [text])

  const { data, error, loading } = useAdminData(`/admin/members?q=${encodeURIComponent(q)}&page=${page}`)
  const pages = data ? Math.max(1, Math.ceil(data.total / data.page_size)) : 1

  return (
    <>
      <label htmlFor="member-search" className="sr-only">
        Search members
      </label>
      <input
        id="member-search"
        type="search"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Search by username or email…"
        className="mt-8 h-12 w-full max-w-[480px] rounded-full border border-line-strong bg-surface-2 px-5 text-ink placeholder:text-muted"
      />

      <ErrorLine error={error} />

      {data && (
        <>
          <p className="mt-6 text-sm text-muted" aria-busy={loading}>
            {data.total} {data.total === 1 ? 'member' : 'members'}, newest first
          </p>
          <div className="mt-3 overflow-x-auto rounded-[20px] border border-line">
            <table className="w-full min-w-[820px] border-collapse text-left text-[15px]">
              <thead>
                <tr className="border-b border-line text-xs uppercase tracking-[0.08em] text-muted">
                  <th className="px-4 py-3 font-semibold">Member</th>
                  <th className="px-4 py-3 font-semibold">Joined</th>
                  <th className="px-4 py-3 font-semibold">Last sign-in</th>
                  <th className="px-4 py-3 font-semibold">Films</th>
                  <th className="px-4 py-3 font-semibold">Reviews</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody>
                {data.items.map((m) => (
                  <tr key={m.id} className="border-b border-line last:border-b-0">
                    <td className="px-4 py-3">
                      <div className="font-semibold">
                        {m.display_name || m.username}
                        {m.role !== 'member' && (
                          <span className="ml-2 rounded-full bg-accent px-2 py-0.5 text-[11px] font-bold text-accent-ink">
                            {m.role}
                          </span>
                        )}
                      </div>
                      <div className="text-sm text-muted">
                        {m.username} · {m.email}
                        {m.via_google && ' · Google'}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-ink-soft">{fmtDate(m.joined)}</td>
                    <td className="px-4 py-3 text-ink-soft">{fmtDate(m.last_login_at)}</td>
                    <td className="px-4 py-3">{m.films}</td>
                    <td className="px-4 py-3">{m.reviews}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={m.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => onOpen(m.username)}
                        className="h-9 cursor-pointer rounded-full border border-line-strong bg-transparent px-4 text-sm font-semibold text-ink hover:text-accent"
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {data.items.length === 0 && <p className="mt-6 text-lg text-ink-soft">No members found.</p>}

          {pages > 1 && (
            <div className="mt-6 flex items-center gap-4">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="h-10 cursor-pointer rounded-full border border-line-strong bg-transparent px-5 text-sm font-semibold text-ink disabled:cursor-default disabled:opacity-40"
              >
                Previous
              </button>
              <span className="text-sm text-muted">
                Page {page} of {pages}
              </span>
              <button
                type="button"
                disabled={page >= pages}
                onClick={() => setPage((p) => p + 1)}
                className="h-10 cursor-pointer rounded-full border border-line-strong bg-transparent px-5 text-sm font-semibold text-ink disabled:cursor-default disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </>
  )
}

/* ---------- One member ---------- */

function MemberDetail({ username, onBack, isAdmin }) {
  const { authApi } = useAuth()
  const { data: m, error, loading, reload } = useAdminData(`/admin/members/${encodeURIComponent(username)}`)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')

  async function run(request) {
    setBusy(true)
    setActionError('')
    try {
      await request()
      reload()
    } catch (err) {
      setActionError(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  function toggleSuspend() {
    const suspending = m.status === 'active'
    const question = suspending
      ? `Suspend ${m.username}? They will be signed out and can't sign in until you reactivate them.`
      : `Reactivate ${m.username}?`
    if (!window.confirm(question)) return
    run(() =>
      authApi(`/admin/members/${encodeURIComponent(m.username)}/status`, {
        method: 'POST',
        body: { status: suspending ? 'suspended' : 'active' },
      }),
    )
  }

  function changeRole(role) {
    if (role === m.role) return
    if (!window.confirm(`Make ${m.username} a ${role}?`)) return
    run(() =>
      authApi(`/admin/members/${encodeURIComponent(m.username)}/role`, { method: 'POST', body: { role } }),
    )
  }

  function setHidden(entry, hidden) {
    run(() => authApi(`/admin/reviews/${entry.id}/hidden`, { method: 'POST', body: { hidden } }))
  }

  return (
    <>
      <button
        type="button"
        onClick={onBack}
        className="mt-8 cursor-pointer border-0 bg-transparent p-0 text-sm font-semibold text-ink-soft hover:text-accent"
      >
        ← All members
      </button>

      <ErrorLine error={error} />
      {loading && !m && <p className="mt-6 text-ink-soft">Loading…</p>}

      {m && (
        <>
          <div className="mt-6 flex flex-wrap items-start justify-between gap-6">
            <div className="min-w-0">
              <h2 className="m-0 text-[clamp(28px,4vw,40px)] font-extrabold leading-[1.05] tracking-[-0.03em]">
                {m.display_name || m.username}
              </h2>
              <div className="mt-2 text-[15px] text-muted">
                {m.username} · {m.email}
                {m.via_google && ' · signed up with Google'}
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-ink-soft">
                <StatusBadge status={m.status} />
                <span>Role: {m.role}</span>
                <span>Joined {fmtDate(m.joined)}</span>
                <span>Last sign-in: {fmtTime(m.last_login_at)}</span>
                <span>{m.is_private ? 'Private profile' : 'Public profile'}</span>
              </div>
              {m.bio && <p className="mt-4 max-w-[560px] text-ink-soft">{m.bio}</p>}
              {m.status === 'active' && !m.is_private && (
                <Link to={`/u/${m.username}`} className="mt-4 inline-block text-sm font-semibold text-accent underline">
                  Open public profile
                </Link>
              )}
            </div>

            {isAdmin && (
              <div className="flex flex-wrap items-center gap-3">
                <label htmlFor="role-select" className="sr-only">
                  Role
                </label>
                <select
                  id="role-select"
                  value={m.role}
                  disabled={busy}
                  onChange={(e) => changeRole(e.target.value)}
                  className="h-11 cursor-pointer rounded-full border border-line-strong bg-surface-2 px-4 text-ink"
                >
                  <option value="member">member</option>
                  <option value="moderator">moderator</option>
                  <option value="admin">admin</option>
                </select>
                <button
                  type="button"
                  disabled={busy || m.status === 'deleted'}
                  onClick={toggleSuspend}
                  className={`h-11 cursor-pointer rounded-full px-6 font-bold disabled:opacity-50 ${
                    m.status === 'active'
                      ? 'border border-danger bg-transparent text-danger'
                      : 'border-0 bg-accent text-accent-ink'
                  }`}
                >
                  {m.status === 'active' ? 'Suspend' : 'Reactivate'}
                </button>
              </div>
            )}
          </div>

          {actionError && (
            <p role="alert" className="mt-4 text-sm text-danger">
              {actionError}
            </p>
          )}

          <div className="mt-8 grid max-w-[520px] grid-cols-2 gap-4">
            <Stat label="Films logged" value={m.films} />
            <Stat label="Reviews written" value={m.reviews} />
          </div>

          <h3 className="m-0 mt-12 text-[24px] font-extrabold tracking-[-0.02em]">Their work</h3>

          {m.entries === null && (
            <p className="mt-4 rounded-[20px] border border-line bg-surface p-6 text-ink-soft">
              This member’s profile is private, so their diary and reviews stay hidden, even from admins. You can see
              only the counts above.
            </p>
          )}

          {m.entries?.length === 0 && <p className="mt-4 text-ink-soft">Nothing logged yet.</p>}

          <ul className="m-0 mt-5 flex list-none flex-col gap-4 p-0">
            {m.entries?.map((e) => (
              <li key={e.id} className="flex gap-4 rounded-[20px] border border-line bg-surface p-4">
                <div className="aspect-[2/3] w-[64px] flex-none overflow-hidden rounded-lg bg-surface-2">
                  {e.poster_url && <img src={e.poster_url} alt="" loading="lazy" className="h-full w-full object-cover" />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-semibold">
                    <Link to={`/movie/${e.tmdb_id}`} className="hover:text-accent">
                      {e.title}
                    </Link>
                    {e.year && <span className="ml-2 text-sm font-normal text-muted">{e.year}</span>}
                  </div>
                  <div className="mt-1 text-sm text-muted">
                    {e.rating != null ? `${e.rating} ★ · ` : ''}
                    Watched {fmtDate(e.watched_on)}
                  </div>
                  {e.review && (
                    <>
                      <p className="mt-3 whitespace-pre-line rounded-xl bg-surface-2 p-3 text-[15px] leading-[1.55] text-ink-soft">
                        {e.review}
                      </p>
                      <div className="mt-3 flex items-center gap-3">
                        {e.review_hidden && <span className="text-sm font-semibold text-danger">Hidden from the public</span>}
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => setHidden(e, !e.review_hidden)}
                          className="h-9 cursor-pointer rounded-full border border-line-strong bg-transparent px-4 text-sm font-semibold text-ink hover:text-accent disabled:opacity-50"
                        >
                          {e.review_hidden ? 'Restore review' : 'Hide review'}
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  )
}

/* ---------- Reports ---------- */

function Reports({ onOpenMember }) {
  const { authApi } = useAuth()
  const { data: reports, error, reload } = useAdminData('/admin/reports')
  const [busyId, setBusyId] = useState(null)
  const [actionError, setActionError] = useState('')

  async function resolve(report, action) {
    setBusyId(report.id)
    setActionError('')
    try {
      await authApi(`/admin/reports/${report.id}/resolve`, { method: 'POST', body: { action } })
      reload() // hiding a review also closes every other report about it
    } catch (err) {
      setActionError(errorText(err))
    } finally {
      setBusyId(null)
    }
  }

  return (
    <>
      <ErrorLine error={error} />
      {actionError && (
        <p role="alert" className="mt-6 text-danger">
          {actionError}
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
              <span>{fmtDate(report.created_at)}</span>
            </div>

            <div className="mt-4">
              <Link to={`/movie/${report.tmdb_id}`} className="text-lg font-bold hover:text-accent">
                {report.title}
              </Link>
              <span className="ml-2 text-sm text-muted">
                review by{' '}
                <button
                  type="button"
                  onClick={() => onOpenMember(report.author_username)}
                  className="cursor-pointer border-0 bg-transparent p-0 text-sm text-muted underline hover:text-accent"
                >
                  {report.author_username}
                </button>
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
    </>
  )
}

/* ---------- The page ---------- */

const TABS = [
  ['overview', 'Overview'],
  ['members', 'Members'],
  ['reports', 'Reports'],
]

export default function Admin() {
  const { user, loading: authLoading } = useAuth()
  const { pathname } = useLocation()
  const [tab, setTab] = useState(pathname.endsWith('/reports') ? 'reports' : 'overview')
  const [selected, setSelected] = useState(null) // the member whose page is open

  useEffect(() => {
    document.title = 'Admin | Reelix'
  }, [])

  const allowed = user && (user.role === 'admin' || user.role === 'moderator')
  const isAdmin = user?.role === 'admin'
  // Visit figures are for admins only, so moderators don't get this tab.
  const tabs = isAdmin ? [...TABS, ['visitors', 'Visitors']] : TABS

  function goTo(next) {
    setSelected(null)
    setTab(next)
  }

  function openMember(username) {
    setSelected(username)
    setTab('members')
  }

  return (
    <>
      <SiteHeader />
      <main className="gutter mx-auto max-w-[1100px] pb-20 pt-12 box-content">
        <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-accent">Admin</div>
        <h1 className="m-0 mt-2.5 text-[clamp(32px,5vw,48px)] font-extrabold leading-[1.02] tracking-[-0.03em]">
          Running Reelix
        </h1>

        {!authLoading && !user && (
          <p className="mt-8 text-lg text-ink-soft">
            Please <Link to="/signin" className="font-semibold text-accent underline">sign in</Link> first.
          </p>
        )}

        {!authLoading && user && !allowed && (
          <p role="alert" className="mt-8 text-lg text-danger">
            You don’t have access to this page.
          </p>
        )}

        {allowed && (
          <>
            <div className="mt-8 flex flex-wrap gap-2" role="tablist" aria-label="Admin sections">
              {tabs.map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={tab === id}
                  onClick={() => goTo(id)}
                  className={`h-10 cursor-pointer rounded-full border px-5 text-sm font-semibold ${
                    tab === id
                      ? 'border-accent bg-accent text-accent-ink'
                      : 'border-line-strong bg-transparent text-ink-soft hover:text-accent'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {tab === 'overview' && <Overview goTo={goTo} />}
            {tab === 'members' &&
              (selected ? (
                <MemberDetail key={selected} username={selected} onBack={() => setSelected(null)} isAdmin={isAdmin} />
              ) : (
                <Members onOpen={setSelected} />
              ))}
            {tab === 'reports' && <Reports onOpenMember={openMember} />}
            {tab === 'visitors' && isAdmin && <Visitors onOpenMember={openMember} />}
          </>
        )}
      </main>
    </>
  )
}