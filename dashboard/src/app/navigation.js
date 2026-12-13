import Overview from './owner/Overview'

/* Owner pages. `id` is the hash route (#/id). Settings stays off the
   dock and opens from the gear in the top bar. */
export const VIEWS = [
  { id: 'dashboard', label: 'Overview', icon: 'home', hint: 'Calls, quotes, and today’s jobs', page: Overview },
  { id: 'calls', label: 'Calls', icon: 'phone', hint: 'Intake calls Jet answered', load: () => import('./owner/Calls.jsx').then((m) => m.default) },
  { id: 'walkthroughs', label: 'Video Walkthroughs', icon: 'video', hint: 'Camera inspections and what Jet saw', load: () => import('./owner/Walkthroughs.jsx').then((m) => m.default) },
  { id: 'quotes', label: 'Quotes', icon: 'receipt', hint: 'Approve an estimate and text the booking link', load: () => import('./owner/Quotes.jsx').then((m) => m.default) },
  { id: 'leads', label: 'Leads & Messages', icon: 'chat', hint: 'Homeowner texts and intake links', load: () => import('./owner/Leads.jsx').then((m) => m.default) },
  { id: 'calendar', label: 'Calendar', icon: 'calendar', hint: 'Booked jobs and service visits', load: () => import('./owner/Calendar.jsx').then((m) => m.default) },
  { id: 'settings', label: 'Settings', icon: 'gear', hint: 'Profile, theme, and notifications', rail: false, load: () => import('./owner/Settings.jsx').then((m) => m.default) },
]

export const RAIL = VIEWS.filter((view) => view.rail !== false)
export const ORDER = VIEWS.map((view) => view.id)

const loaded = Object.fromEntries(VIEWS.filter((view) => view.page).map((view) => [view.id, view.page]))
const loading = {}

export const pageFor = (id) => loaded[id]

export function preloadPage(id) {
  if (loaded[id]) return Promise.resolve(loaded[id])
  const view = VIEWS.find((item) => item.id === id)
  if (!view?.load) return Promise.resolve(undefined)
  loading[id] ??= view.load().then((component) => {
    loaded[id] = component
    return component
  })
  return loading[id]
}
