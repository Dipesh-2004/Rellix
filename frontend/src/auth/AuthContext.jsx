import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { ApiError, api } from '../lib/api.js'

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

  // The newest access token, readable from inside functions without making them change.
  const tokenRef = useRef(null)
  // The refresh that is running right now, if any. Everyone who needs one waits for this same one.
  const refreshing = useRef(null)

  const applySession = useCallback((data) => {
    tokenRef.current = data.access_token
    setUser(data.user)
    setAccessToken(data.access_token)
    writeRefresh(data.refresh_token)
  }, [])

  const clearSession = useCallback(() => {
    tokenRef.current = null
    setUser(null)
    setAccessToken(null)
    writeRefresh(null)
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

  // Get a new access token using the saved refresh token. Returns the new access token.
  const refreshSession = useCallback(() => {
    if (!refreshing.current) {
      const stored = readRefresh()
      const request = stored
        ? api('/auth/refresh', { method: 'POST', body: { refresh_token: stored } })
        : Promise.reject(new ApiError(401, 'Your session ended. Please sign in again.'))

      refreshing.current = request
        .then((data) => {
          applySession(data)
          return data.access_token
        })
        .catch((err) => {
          // Sign out only when the server says the session is really over.
          // A network problem should not log the member out.
          if (err.status >= 400 && err.status < 500) clearSession()
          throw err
        })
        .finally(() => {
          refreshing.current = null
        })
    }
    return refreshing.current
  }, [applySession, clearSession])

  // Use this for anything that needs the member to be signed in.
  const authApi = useCallback(
    async (path, options = {}) => {
      try {
        return await api(path, { ...options, token: tokenRef.current })
      } catch (err) {
        if (err.status !== 401) throw err
        const fresh = await refreshSession()
        return api(path, { ...options, token: fresh })
      }
    },
    [refreshSession],
  )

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

  // "Continue with Google". The credential is the token Google gave the website.
  const signInWithGoogle = useCallback(
    async (credential) => {
      applySession(await api('/auth/google', { method: 'POST', body: { credential } }))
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
    clearSession()
    if (stored) {
      try {
        await api('/auth/logout', { method: 'POST', body: { refresh_token: stored } })
      } catch {
        // Already signed out on this device. Nothing more to do.
      }
    }
  }, [clearSession])

  // After the member changes their profile, show the new details everywhere right away.
  const updateUser = useCallback((next) => setUser(next), [])

  const value = useMemo(
    () => ({ user, accessToken, loading, authApi, updateUser, signUp, signIn, signInWithGoogle, resetPassword, signOut }),
    [user, accessToken, loading, authApi, updateUser, signUp, signIn, signInWithGoogle, resetPassword, signOut],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}