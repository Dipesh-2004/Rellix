import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { useAuth } from '../auth/AuthContext.jsx'

const WatchlistContext = createContext(null)

export function WatchlistProvider({ children }) {
  const { user, authApi } = useAuth()
  const signedIn = Boolean(user)
  const [ids, setIds] = useState(() => new Set())

  // When a member is signed in, load the numbers of the films on their watchlist.
  useEffect(() => {
    if (!signedIn) {
      setIds(new Set())
      return
    }
    let active = true
    authApi('/watchlist/ids')
      .then((list) => active && setIds(new Set(list)))
      .catch(() => {})
    return () => {
      active = false
    }
  }, [signedIn, authApi])

  const has = useCallback((id) => ids.has(id), [ids])

  // Add or remove a film. The button changes at once, and goes back if the server says no.
  const toggle = useCallback(
    async (movie) => {
      const wasSaved = ids.has(movie.id)
      const change = (add) =>
        setIds((prev) => {
          const next = new Set(prev)
          if (add) next.add(movie.id)
          else next.delete(movie.id)
          return next
        })

      change(!wasSaved)
      try {
        if (wasSaved) {
          await authApi(`/watchlist/${movie.id}`, { method: 'DELETE' })
        } else {
          await authApi(`/watchlist/${movie.id}`, {
            method: 'PUT',
            body: {
              title: movie.title,
              year: movie.year ?? null,
              poster_url: movie.poster_url ?? null,
            },
          })
        }
      } catch (err) {
        change(wasSaved)
        throw err
      }
    },
    [ids, authApi],
  )

  const value = useMemo(() => ({ ids, has, toggle }), [ids, has, toggle])

  return <WatchlistContext.Provider value={value}>{children}</WatchlistContext.Provider>
}

export function useWatchlist() {
  const ctx = useContext(WatchlistContext)
  if (!ctx) throw new Error('useWatchlist must be used inside <WatchlistProvider>')
  return ctx
}