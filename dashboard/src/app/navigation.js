import FxDashboard from './Dashboard'

/* ------------------------------------------------------------------
   NAVIGATION — every page in the app, in dock order.

   To add a page: create a component, add a line here with a unique
   `id` (it becomes the URL: #/id), a `label`, an `icon` name from
   src/components/Icon.jsx, and `load` returning the component.
   To hide a page from the dock but keep it reachable (menus, ⌘K),
   set `rail: false`. To remove a page, delete its line.

   The dashboard ships in the main bundle; every other page is its
   own small file that loads the first time it's needed and is
   pre-fetched in the background shortly after start-up.
   The first nine dock pages answer to the number keys 1–9.
   ------------------------------------------------------------------ */
export const VIEWS = [
  { id: 'dashboard', label: 'Dashboard', icon: 'dots', stroke: 4.2, page: FxDashboard, hint: 'Command centre and sales overview' },
  { id: 'pipeline', label: 'Pipeline', icon: 'kanban', load: () => import('./CrmPages').then((m) => m.FxPipeline), hint: 'Every deal by stage — drag to move' },
  { id: 'leads', label: 'Leads', icon: 'leads', load: () => import('./CrmPages').then((m) => m.FxLeads), hint: 'Score, qualify and convert' },
  { id: 'clients', label: 'Clients', icon: 'users', load: () => import('./Pages').then((m) => m.FxClients), hint: 'Accounts and contacts' },
  { id: 'quotes', label: 'Quotes', icon: 'receipt', load: () => import('./Pages').then((m) => m.FxQuotes), hint: 'Proposals and pricing' },
  { id: 'tasks', label: 'Tasks', icon: 'checkSquare', load: () => import('./CrmPages').then((m) => m.FxTasks), hint: 'Calls, emails and follow-ups' },
  { id: 'messages', label: 'Messages', icon: 'chat', load: () => import('./pages/Messages').then((m) => m.default), hint: 'Conversations with clients' },
  { id: 'calls', label: 'Calls', icon: 'phone', load: () => import('./pages/Calls').then((m) => m.default), hint: 'Call log, dialer and upcoming calls' },
  { id: 'meetings', label: 'Meetings', icon: 'calendar', load: () => import('./Pages').then((m) => m.FxMeetings), hint: 'Schedule and agenda' },
  { id: 'project', label: 'Projects', icon: 'briefcase', load: () => import('./Pages').then((m) => m.FxProjects), hint: 'Delivery after the deal is won' },
  { id: 'notes', label: 'Notes', icon: 'doc', load: () => import('./Pages').then((m) => m.FxNotes), hint: 'Meeting notes and ideas' },
  { id: 'files', label: 'Files', icon: 'cloud', load: () => import('./pages/Files').then((m) => m.default), hint: 'Contracts, proposals and storage' },
  { id: 'videos', label: 'Recordings', icon: 'video', load: () => import('./pages/Recordings').then((m) => m.default), hint: 'Call recordings and demos' },
  { id: 'saved', label: 'Saved', icon: 'bookmark', load: () => import('./pages/Saved').then((m) => m.default), hint: 'Saved for later' },
  { id: 'profile', label: 'Profile', icon: 'user', load: () => import('./pages/Profile').then((m) => m.default), hint: 'Your profile and activity', rail: false },
  { id: 'settings', label: 'Settings', icon: 'gear', load: () => import('./pages/Settings').then((m) => m.default), hint: 'Workspace and preferences', rail: false },
]

export const RAIL = VIEWS.filter((v) => v.rail !== false)
export const ORDER = VIEWS.map((v) => v.id)

/* ---------------- page loading ---------------- */
const loaded = Object.fromEntries(VIEWS.filter((v) => v.page).map((v) => [v.id, v.page]))
const loading = {}

/** The page component for `id`, or undefined while it is still loading. */
export const pageFor = (id) => loaded[id]

/** Starts loading a page (safe to call often); resolves with the component. */
export function preloadPage(id) {
  if (loaded[id]) return Promise.resolve(loaded[id])
  const v = VIEWS.find((x) => x.id === id)
  if (!v?.load) return Promise.resolve(undefined)
  loading[id] ??= v.load().then((C) => {
    loaded[id] = C
    return C
  })
  return loading[id]
}
