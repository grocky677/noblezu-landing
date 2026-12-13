/** Owner session for the Jet dashboard. The password is never stored. */

export const SESSION_KEY = 'jet_owner_session'

export function readOwnerSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    if (!raw) return null
    const data = JSON.parse(raw)
    if (!data || typeof data !== 'object') return null
    const email = typeof data.email === 'string' ? data.email.trim() : ''
    const token = typeof data.token === 'string' ? data.token : ''
    if (!email && !token) return null
    const ownerId = typeof data.ownerId === 'string' && data.ownerId.trim() ? data.ownerId.trim() : 'demo'
    const ownerName = typeof data.ownerName === 'string' ? data.ownerName : ''
    return { token, ownerId, ownerName, email }
  } catch {
    return null
  }
}

export function clearOwnerSession() {
  try {
    localStorage.removeItem(SESSION_KEY)
  } catch {
    /* private mode */
  }
}

/** Send visitors without a session to the Jet owner sign-in page. */
export function requireOwnerSession() {
  if (readOwnerSession()) return true
  window.location.replace('/login')
  return false
}
