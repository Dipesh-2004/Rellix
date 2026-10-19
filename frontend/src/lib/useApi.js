import { useEffect, useState } from 'react'
import { api } from './api.js'

// useApi('/movies/trending') -> { data, error, loading }
// Pass null as the path to do nothing (for example, when there is nothing to search for yet).
export function useApi(path) {
  const [state, setState] = useState({ data: null, error: null, loading: Boolean(path) })

  useEffect(() => {
    if (!path) {
      setState({ data: null, error: null, loading: false })
      return
    }

    let active = true
    setState((s) => ({ ...s, loading: true, error: null }))

    api(path)
      .then((data) => active && setState({ data, error: null, loading: false }))
      .catch((error) => active && setState({ data: null, error, loading: false }))

    // If the page changes before the answer arrives, ignore the late answer.
    return () => {
      active = false
    }
  }, [path])

  return state
}