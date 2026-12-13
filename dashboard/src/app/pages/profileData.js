/* ------------------------------------------------------------------
   Profile data for Jet (ported from v22's ME / SKILLS / FOCUS).

   The signed-in rep's editable details live in a tiny external store
   so the Settings page can edit them and the Profile page picks the
   change up straight away. Saved to localStorage, like the theme.
   ------------------------------------------------------------------ */
import { useSyncExternalStore } from 'react'
import { TEAM } from '../data'

/** A minimal subscribable store. `persist` keeps it in localStorage between visits. */
export function createStore(key, defaults, persist = true) {
  let state = defaults
  if (persist) {
    try {
      const raw = window.localStorage.getItem(key)
      if (raw) state = { ...defaults, ...JSON.parse(raw) }
    } catch {
      /* storage blocked — keep the defaults */
    }
  }
  const subs = new Set()
  return {
    get: () => state,
    set(patch) {
      state = { ...state, ...(typeof patch === 'function' ? patch(state) : patch) }
      if (persist) {
        try {
          window.localStorage.setItem(key, JSON.stringify(state))
        } catch {
          /* quota or private mode — the change still applies for this visit */
        }
      }
      subs.forEach((f) => f())
    },
    subscribe(f) {
      subs.add(f)
      return () => subs.delete(f)
    },
  }
}

/** Subscribe a component to a store made by createStore. */
export const useStore = (store) => useSyncExternalStore(store.subscribe, store.get)

/* ---------------- the signed-in rep ---------------- */
export const PROFILE_DEFAULT = {
  first: 'Daniel',
  last: 'Reed',
  title: 'Sales team lead',
  team: 'Jet Sales',
  email: 'daniel.reed@jet.team',
  phone: '+1 (212) 555-0148',
  city: 'New York, US',
  territory: 'na',
  bio: 'I lead a team of six account executives selling across North America and Europe. Twelve years in B2B SaaS — I love a sharp discovery call, a clean forecast and a contract that renews itself.',
  photo: TEAM.me.photo,
  hue: TEAM.me.hue,
  cover: 'jet',
  status: 'available',
  specialties: ['Enterprise SaaS', 'Negotiation', 'Team coaching'],
}

export const profileStore = createStore('v29-profile-1', PROFILE_DEFAULT)

/** The fields the Settings page edits (the rest are set from the Profile page itself). */
export const PROFILE_FIELDS = ['first', 'last', 'title', 'team', 'email', 'phone', 'city', 'territory', 'bio', 'photo', 'hue']

export const STATUSES = [
  { key: 'available', label: 'Available' },
  { key: 'call', label: 'On a call' },
  { key: 'away', label: 'Away' },
]

export const COVERS = [
  { key: 'jet', label: 'Jet' },
  { key: 'peach', label: 'Peach' },
  { key: 'charcoal', label: 'Charcoal' },
  { key: 'hatch', label: 'Hatch' },
]

/** Avatar tints for the initials fallback (hues, like TEAM). */
export const TINTS = [24, 8, 340, 280, 200, 160, 110]

export const SPECIALTIES = ['Enterprise SaaS', 'Discovery calls', 'Negotiation', 'Multi-year renewals', 'Forecasting', 'Team coaching', 'Product demos', 'APAC expansion']

/** What each teammate does on Daniel's team. */
export const ROLES = {
  ava: 'Account executive',
  leo: 'Account executive',
  zoe: 'Sales development rep',
  omar: 'Senior account executive',
  nina: 'Customer success',
  sam: 'Sales engineer',
  liam: 'New hire · SDR',
  emma: 'New hire · AE',
  ethan: 'New hire · SDR',
  olivia: 'New hire · AE',
}

export const ACTIVITY_METRICS = [
  { key: 'calls', label: 'Calls', unit: 'calls' },
  { key: 'emails', label: 'Emails', unit: 'emails' },
  { key: 'meetings', label: 'Meetings', unit: 'meetings' },
]

export const PERIODS = [
  { key: 3, label: '3M' },
  { key: 6, label: '6M' },
  { key: 12, label: '12M' },
]
