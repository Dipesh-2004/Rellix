import { useEffect, useRef } from 'react'

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID

// Load Google's sign-in script once, however many times the button appears.
let scriptPromise = null
function loadGoogle() {
  if (window.google?.accounts?.id) return Promise.resolve(window.google)
  scriptPromise ??= new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = 'https://accounts.google.com/gsi/client'
    script.async = true
    script.defer = true
    script.onload = () => resolve(window.google)
    script.onerror = () => {
      scriptPromise = null
      reject(new Error('Could not load Google sign-in. Check your connection and try again.'))
    }
    document.head.appendChild(script)
  })
  return scriptPromise
}

// Google draws the button itself. When the person finishes, Google hands us a token,
// and we send it to our backend, which checks it really came from Google.
export default function GoogleButton({ onCredential, onError }) {
  const box = useRef(null)
  const handlers = useRef({ onCredential, onError })

  useEffect(() => {
    handlers.current = { onCredential, onError }
  })

  useEffect(() => {
    if (!CLIENT_ID) return
    let active = true
    loadGoogle()
      .then((google) => {
        if (!active || !box.current) return
        google.accounts.id.initialize({
          client_id: CLIENT_ID,
          callback: (response) => handlers.current.onCredential(response.credential),
        })
        box.current.innerHTML = ''
        google.accounts.id.renderButton(box.current, {
          type: 'standard',
          theme: 'filled_black',
          size: 'large',
          shape: 'pill',
          text: 'continue_with',
          logo_alignment: 'left',
          width: Math.min(400, Math.max(200, box.current.offsetWidth || 400)),
        })
      })
      .catch((err) => handlers.current.onError?.(err.message))
    return () => {
      active = false
    }
  }, [])

  // No Client ID set up yet, so no button is shown.
  if (!CLIENT_ID) return null

  return <div ref={box} className="flex min-h-[44px] w-full justify-center" />
}