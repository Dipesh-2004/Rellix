import { useState } from 'react'
import TextField from './TextField.jsx'

export default function PasswordField(props) {
  const [show, setShow] = useState(false)

  return (
    <TextField
      {...props}
      type={show ? 'text' : 'password'}
      trailing={
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          aria-label={show ? 'Hide password' : 'Show password'}
          className="absolute right-1 top-1 h-11 cursor-pointer border-0 bg-transparent px-3.5 text-sm font-semibold text-ink-soft hover:text-accent"
        >
          {show ? 'Hide' : 'Show'}
        </button>
      }
    />
  )
}