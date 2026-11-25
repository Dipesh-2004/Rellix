import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'
import { api } from '../lib/api.js'

const KEY = 'reelix_visitor'
let memoryId = null

function makeId() {
  const c = globalThis.crypto
  return c?.randomUUID ? c.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 14)}`
}

// A random number kept in this browser. It is not a name and not an IP address.
function visitorId() {
  try {
    let id = localStorage.getItem(KEY)
    if (!id) {
      id = makeId()
      localStorage.setItem(KEY, id)
    }
    return id
  } catch {
    memoryId ??= makeId()
    return memoryId
  }
}

// Respect "Do Not Track" and "Global Privacy Control": record nothing for those visitors.
function doNotTrack() {
  return navigator.doNotTrack === '1' || window.doNotTrack === '1' || navigator.globalPrivacyControl === true
}

// Tells the backend about each page visit. It shows nothing on the page.
export default function VisitTracker() {
  const { pathname } = useLocation()
  const { user, loading, authApi } = useAuth()
  const userId = user?.id ?? null

  useEffect(() => {
    if (loading || doNotTrack() || pathname.startsWith('/admin')) return
    const options = { method: 'POST', body: { visitor_id: visitorId() } }
    const send = userId ? authApi('/visits/ping', options) : api('/visits/ping', options)
    send.catch(() => {
      // Counting visits must never get in the way of using the site.
    })
  }, [pathname, userId, loading, authApi])

  return null
}