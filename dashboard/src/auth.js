/** Owner session for the Jet dashboard. The password and the cookie are never stored here. */

import { clearOwnerMemory, loginHref, readOwnerMemory, signOutOwner } from '../../src/ownerSession.ts'

export const SESSION_KEY = 'jet_owner_session'

export function readOwnerSession() {
  const memory = readOwnerMemory()
  if (!memory?.ownerId || memory.ownerId.toLowerCase() === 'demo') return null
  return {
    token: '',
    ownerId: memory.ownerId,
    ownerName: memory.ownerName,
    email: memory.email,
  }
}

export function clearOwnerSession() {
  clearOwnerMemory()
  try {
    localStorage.removeItem(SESSION_KEY)
  } catch {
    /* private mode */
  }
}

/** A hand-written localStorage value does not count as a session. */
export function requireOwnerSession() {
  if (readOwnerSession()) return true
  window.location.replace(loginHref())
  return false
}

export async function signOutAndLeave() {
  await signOutOwner((href) => window.location.assign(href))
  clearOwnerSession()
}
