import { useEffect, useState } from 'react'
import { api } from './api.js'
import { useAuth } from '../auth/AuthContext.jsx'

// useApi('/movies/trending')                  -> public data
// useApi('/diary', { auth: true })            -> data that needs you to be signed in
// Pass null as the path to do nothing (nothing to load yet).
export function useApi(path, { auth = false } = {}) {
  const { authApi } = useAuth()
  const [state, setState] = useState({ data: null, error: null, loading: Boolean(path) })

  useEffect(() => {
    if (!path) {
      setState({ data: null, error: null, loading: false })
      return
    }

    let active = true
    setState((s) => ({ ...s, loading: true, error: null }))

    const request = auth ? authApi(path) : api(path)
    request
      .then((data) => active && setState({ data, error: null, loading: false }))
      .catch((error) => active && setState({ data: null, error, loading: false }))

    // If the page changes before the answer arrives, ignore the late answer.
    return () => {
      active = false
    }
  }, [path, auth, authApi])

  return state
}