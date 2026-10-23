import { API_BASE } from './api.js'

// A photo saved on Reelix has a path like "/avatars/…". A Google photo is already a full address.
export function avatarSrc(url) {
  if (!url) return null
  return url.startsWith('/') ? `${API_BASE}${url}` : url
}