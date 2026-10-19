import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api } from '../lib/api.js'

const AuthContext = createContext(null)
const REFRESH_KEY = 'reelix_refresh'

function readRefresh() {
  try {
    return localStorage.getItem(REFRESH_KEY)
  } catch {
    return null
  }
}

function writeRefresh(value) {
  try {
    if (value) localStorage.setItem(REFRESH_KEY, value)
    else localStorage.removeItem(REFRESH_KEY)
  } catch {
    // Storage can be blocked (private window). The member just has to sign in again next visit.
  }
}

// Restoring a session uses up the saved refresh token, and each one works only once. React's
// development mode runs effects twice, so we share ONE request between both runs.
let restoring = null
function restoreSession() {
  const stored = readRefresh()
  if (!stored) return Promise.resolve(null)
  return api('/auth/refresh', { method: 'POST', body: { refresh_token: stored } }).catch(() => {
    writeRefresh(null)
    return null
  })
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [accessToken, setAccessToken] = useState(null)
  const [loading, setLoading] = useState(true)

  const applySession = useCallback((data) => {
    setUser(data.user)
    setAccessToken(data.access_token)
    writeRefresh(data.refresh_token)
  }, [])

  // When the site opens, quietly sign the member back in if they were signed in before.
  useEffect(() => {
    let active = true
    restoring ??= restoreSession()
    restoring.then((data) => {
      if (!active) return
      if (data) applySession(data)
      setLoading(false)
    })
    return () => {
      active = false
    }
  }, [applySession])

  const signUp = useCallback(
    async (fields) => {
      applySession(await api('/auth/signup', { method: 'POST', body: fields }))
    },
    [applySession],
  )

  const signIn = useCallback(
    async (identifier, password) => {
      applySession(await api('/auth/login', { method: 'POST', body: { identifier, password } }))
    },
    [applySession],
  )

  const resetPassword = useCallback(
    async (token, password) => {
      applySession(await api('/auth/password/reset', { method: 'POST', body: { token, password } }))
    },
    [applySession],
  )

  const signOut = useCallback(async () => {
    const stored = readRefresh()
    setUser(null)
    setAccessToken(null)
    writeRefresh(null)
    if (stored) {
      try {
        await api('/auth/logout', { method: 'POST', body: { refresh_token: stored } })
      } catch {
        // Already signed out on this device. Nothing more to do.
      }
    }
  }, [])

  const value = useMemo(
    () => ({ user, accessToken, loading, signUp, signIn, resetPassword, signOut }),
    [user, accessToken, loading, signUp, signIn, resetPassword, signOut],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}