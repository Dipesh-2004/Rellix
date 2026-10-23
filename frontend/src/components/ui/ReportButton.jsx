import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext.jsx'

const REASONS = [
  ['spam', 'Spam or advertising'],
  ['abusive', 'Abusive or hateful'],
  ['spoiler', 'Spoilers without a warning'],
  ['other', 'Something else'],
]

export default function ReportButton({ entryId }) {
  const { user, authApi } = useAuth()
  const navigate = useNavigate()
  const ref = useRef(null)
  const [reason, setReason] = useState('spam')
  const [note, setNote] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  function open() {
    if (!user) {
      navigate('/signin')
      return
    }
    setDone(false)
    setError('')
    ref.current?.showModal()
  }

  async function send(e) {
    e.preventDefault()
    setSending(true)
    setError('')
    try {
      await authApi(`/reviews/${entryId}/report`, {
        method: 'POST',
        body: { reason, note: note.trim() || null },
      })
      setDone(true)
      setNote('')
    } catch (err) {
      setError(err.status === 401 ? 'Your session ended. Please sign in again.' : err.message)
    } finally {
      setSending(false)
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={open}
        className="cursor-pointer border-0 bg-transparent p-0 text-sm text-muted underline hover:text-accent"
      >
        Report
      </button>

      <dialog
        ref={ref}
        className="m-auto rounded-3xl border border-line-strong bg-surface p-0 text-ink backdrop:bg-black/70"
      >
        <div className="w-[min(440px,92vw)] p-7">
          {done ? (
            <>
              <h2 className="m-0 text-2xl font-extrabold tracking-[-0.02em]">Thank you.</h2>
              <p className="mt-3 text-ink-soft">We got your report and a moderator will take a look.</p>
              <button
                type="button"
                onClick={() => ref.current?.close()}
                className="mt-6 h-11 cursor-pointer rounded-full border-0 bg-accent px-6 font-bold text-accent-ink"
              >
                Close
              </button>
            </>
          ) : (
            <form onSubmit={send}>
              <h2 className="m-0 text-2xl font-extrabold tracking-[-0.02em]">Report this review</h2>
              <fieldset className="mt-5 border-0 p-0">
                <legend className="sr-only">Why are you reporting it?</legend>
                {REASONS.map(([value, label]) => (
                  <label key={value} className="flex cursor-pointer items-center gap-3 py-2">
                    <input type="radio" name="reason" value={value} checked={reason === value} onChange={() => setReason(value)} />
                    {label}
                  </label>
                ))}
              </fieldset>
              <label htmlFor="report-note" className="mt-4 block text-sm font-semibold">
                Anything we should know? (optional)
              </label>
              <textarea
                id="report-note"
                value={note}
                maxLength={300}
                rows={3}
                onChange={(e) => setNote(e.target.value)}
                className="mt-2 w-full rounded-xl border border-line-strong bg-surface-2 px-4 py-3 text-ink"
              />
              {error && (
                <p role="alert" className="mt-3 text-sm text-danger">
                  {error}
                </p>
              )}
              <div className="mt-5 flex gap-3">
                <button
                  type="submit"
                  disabled={sending}
                  className="h-11 cursor-pointer rounded-full border-0 bg-accent px-6 font-bold text-accent-ink disabled:opacity-50"
                >
                  {sending ? 'Sending…' : 'Send report'}
                </button>
                <button
                  type="button"
                  onClick={() => ref.current?.close()}
                  className="h-11 cursor-pointer rounded-full border border-line-strong bg-transparent px-6 font-semibold text-ink"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>
      </dialog>
    </>
  )
}