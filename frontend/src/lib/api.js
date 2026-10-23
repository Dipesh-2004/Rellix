const BASE = import.meta.env.VITE_API_URL ?? '/api'

// The backend's address. Pictures that live on the backend need it in front of their path.
export const API_BASE = BASE

export class ApiError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

// The backend sends errors as { detail: "text" } or { detail: [ {msg: "..."} ] }. Turn both into one string.
function messageFrom(data, fallback) {
  const d = data?.detail
  if (typeof d === 'string') return d
  if (Array.isArray(d) && d.length) {
    return d
      .map((e) => e.msg?.replace(/^Value error, /, ''))
      .filter(Boolean)
      .join(' ')
  }
  return fallback
}

export async function api(path, { method = 'GET', body, token } = {}) {
  // A file upload is sent as it is. Everything else is sent as JSON.
  const isForm = typeof FormData !== 'undefined' && body instanceof FormData

  let res
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      headers: {
        ...(body && !isForm ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
    })
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Check your connection and try again.')
  }

  if (res.status === 204) return null
  const data = await res.json().catch(() => null)
  if (!res.ok) throw new ApiError(res.status, messageFrom(data, 'Something went wrong. Please try again.'))
  return data
}