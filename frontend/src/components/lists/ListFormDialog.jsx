import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../../auth/AuthContext.jsx'

const field = 'mt-2 w-full rounded-xl border border-line-strong bg-surface-2 px-4 text-ink placeholder:text-muted'

function Form({ list, onClose, onSaved }) {
  const { authApi } = useAuth()
  const editing = Boolean(list)
  const [title, setTitle] = useState(list?.title ?? '')
  const [description, setDescription] = useState(list?.description ?? '')
  const [isPublic, setIsPublic] = useState(list?.is_public ?? true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function submit(e) {
    e.preventDefault()
    if (!title.trim()) {
      setError('Give your list a title.')
      return
    }
    setSaving(true)
    setError('')
    try {
      const body = { title: title.trim(), description: description.trim() || null, is_public: isPublic }
      const saved = editing
        ? await authApi(`/lists/${list.id}`, { method: 'PATCH', body })
        : await authApi('/lists', { method: 'POST', body })
      onSaved(saved)
    } catch (err) {
      setError(err.status === 401 ? 'Your session ended. Please sign in again.' : err.message)
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="w-[min(560px,92vw)] p-7">
      <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-accent">
        {editing ? 'Edit list' : 'New list'}
      </div>
      <h2 className="m-0 mt-2 text-3xl font-extrabold tracking-[-0.025em]">
        {editing ? 'Edit your list' : 'Create a list'}
      </h2>

      <label htmlFor="list-title" className="mt-6 block text-sm font-semibold">
        Title
      </label>
      <input
        id="list-title"
        type="text"
        value={title}
        maxLength={100}
        required
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Best sci-fi of the 2010s"
        className={`${field} h-12`}
      />

      <label htmlFor="list-desc" className="mt-6 block text-sm font-semibold">
        Description <span className="font-normal text-muted">(optional)</span>
      </label>
      <textarea
        id="list-desc"
        value={description}
        maxLength={500}
        rows={3}
        onChange={(e) => setDescription(e.target.value)}
        placeholder="What is this list about?"
        className={`${field} resize-y p-4`}
      />
      <div className="mt-1 text-right text-xs text-muted">{description.length} / 500</div>

      <label className="mt-4 flex cursor-pointer items-start gap-3">
        <input
          type="checkbox"
          checked={isPublic}
          onChange={(e) => setIsPublic(e.target.checked)}
          className="mt-1 h-5 w-5 accent-[#D6F24A]"
        />
        <span>
          <span className="block text-[15px] font-semibold">Public list</span>
          <span className="block text-sm text-muted">Anyone can see it. Untick it to keep the list just for you.</span>
        </span>
      </label>

      {error && (
        <p role="alert" className="mt-4 text-sm text-danger">
          {error}
        </p>
      )}

      <div className="mt-7 flex justify-end gap-3">
        <button
          type="button"
          onClick={onClose}
          className="h-12 cursor-pointer rounded-full border border-line-strong bg-transparent px-6 font-semibold text-ink"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className="h-12 cursor-pointer rounded-full border-0 bg-accent px-7 font-bold text-accent-ink disabled:opacity-60"
        >
          {saving ? 'Saving…' : editing ? 'Save changes' : 'Create list'}
        </button>
      </div>
    </form>
  )
}

// list: pass an existing list to edit it. Without it, the window creates a new list.
export default function ListFormDialog({ list, open, onClose, onSaved }) {
  const ref = useRef(null)

  // The browser's built-in <dialog> handles focus, the Esc key and the dark backdrop for us.
  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      className="m-auto rounded-3xl border border-line-strong bg-surface p-0 text-ink backdrop:bg-black/70"
    >
      {open && <Form list={list} onClose={onClose} onSaved={onSaved} />}
    </dialog>
  )
}