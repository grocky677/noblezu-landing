/* ------------------------------------------------------------------
   Demo data for the Jet dashboard (second design in v29).
   ------------------------------------------------------------------ */

const face = (g, n) => `https://randomuser.me/api/portraits/${g}/${n}.jpg`

export const TEAM = {
  me: { name: 'Daniel Reed', photo: face('men', 36), hue: 24, role: 'Sales team lead' },
  ava: { name: 'Ava Martin', photo: face('women', 12), hue: 340 },
  leo: { name: 'Leo Fischer', photo: face('men', 11), hue: 200 },
  zoe: { name: 'Zoe Tanaka', photo: face('women', 33), hue: 280 },
  omar: { name: 'Omar Haddad', photo: face('men', 52), hue: 30 },
  nina: { name: 'Nina Rossi', photo: face('women', 57), hue: 160 },
  sam: { name: 'Sam Carter', photo: face('men', 61), hue: 110 },
  // people the “Add member” button invites, one per click (from v22)
  liam: { name: 'Liam Carter', photo: face('men', 22), hue: 170 },
  emma: { name: 'Emma Wilson', photo: face('women', 44), hue: 20 },
  ethan: { name: 'Ethan Brooks', photo: face('men', 75), hue: 220 },
  olivia: { name: 'Olivia Hayes', photo: face('women', 68), hue: 300 },
}

/* ---------------- team board (from v22) ---------------- */
export const MEMBERS = [
  { id: 'ava', online: true },
  { id: 'leo', online: true },
  { id: 'zoe', online: false },
  { id: 'omar', online: true },
  { id: 'nina', online: false },
  { id: 'sam', online: true },
]
export const INVITES = ['liam', 'emma', 'ethan', 'olivia']

export const STATS = [
  { id: 'deals', label: 'Total Project Deal', value: 1368, delta: 18 },
  { id: 'clients', label: 'Total Clients', value: 593, delta: -5 },
  { id: 'quotes', label: 'Total Quotes', value: 960, delta: 12 },
]

export const APPS = [
  { id: 'whatsapp', name: 'WhatsApp', count: 10 },
  { id: 'telegram', name: 'Telegram', count: 8 },
  { id: 'discord', name: 'Discord', count: 4 },
]

export const DEALS = {
  deals: {
    label: 'Project Deals',
    unit: '',
    max: 250,
    months: [
      { m: 'Jun', v: 168 },
      { m: 'Jul', v: 192 },
      { m: 'Aug', v: 176 },
      { m: 'Sept', v: 230 },
      { m: 'Oct', v: 141 },
      { m: 'Nov', v: 182 },
      { m: 'Dec', v: 205 },
    ],
  },
  revenue: {
    label: 'Revenue',
    unit: 'k',
    max: 250,
    months: [
      { m: 'Jun', v: 122 },
      { m: 'Jul', v: 148 },
      { m: 'Aug', v: 160 },
      { m: 'Sept', v: 214 },
      { m: 'Oct', v: 176 },
      { m: 'Nov', v: 198 },
      { m: 'Dec', v: 238 },
    ],
  },
}

export const COUNTRIES = [
  { code: 'us', name: 'United State', clients: 48, sky: ['#f6b67d', '#e86f3e'] },
  { code: 'gb', name: 'United Kingdom', clients: 36, sky: ['#a9c4ec', '#5b7fc2'] },
  { code: 'de', name: 'Germany', clients: 29, sky: ['#c8d6a8', '#7f9a55'] },
  { code: 'jp', name: 'Japan', clients: 22, sky: ['#f7c4cf', '#d9677f'] },
  { code: 'in', name: 'India', clients: 18, sky: ['#ffd39a', '#f08a2c'] },
]

export const NOTES = [
  { id: 'n1', title: 'Brainstorming for Product Development', project: 'Mazla Project', ago: '2h ago', body: 'Shortlist three onboarding ideas, size them and pick one for the January sprint.', pinned: true },
  { id: 'n2', title: 'Client feedback — Orbit redesign', project: 'Orbit Studio', ago: '5h ago', body: 'They love the new nav. Wants darker charts and a CSV export on every table.', pinned: false },
  { id: 'n3', title: 'Pricing workshop recap', project: 'Northwind', ago: 'Yesterday', body: 'Move to per-seat pricing for teams over 20. Draft a quote template by Friday.', pinned: false },
  { id: 'n4', title: 'Hiring sync', project: 'Internal', ago: 'Mon', body: 'Two frontend interviews this week, one design challenge to review.', pinned: false },
]

/* Meetings sit on a (day offset from today, slot) grid. */
export const SLOTS = [
  { id: 's8', label: '8 AM', from: '8', to: '9 AM' },
  { id: 's12', label: '12 PM', from: '12', to: '1 PM' },
  { id: 's17', label: '5 PM', from: '5', to: '6 PM' },
]

export const MEETINGS = [
  { id: 'm1', day: -2, slot: 's12', title: 'Kick-off call', project: 'Orbit Studio', people: ['ava', 'leo'], extra: 1 },
  { id: 'm2', day: -2, slot: 's17', title: 'Design review', project: 'Mazla Project', people: ['zoe'], extra: 0 },
  { id: 'm3', day: -1, slot: 's8', title: 'Standup', project: 'Internal', people: ['omar', 'nina'], extra: 3 },
  { id: 'm4', day: -1, slot: 's12', title: 'Quote walkthrough', project: 'Northwind', people: ['sam'], extra: 0 },
  { id: 'm5', day: 0, slot: 's12', title: 'Upcoming Today’s Meeting', project: 'Mazla Project', people: ['leo', 'ava'], extra: 2, time: '10 - 11 AM' },
  { id: 'm6', day: 0, slot: 's17', title: 'Retro', project: 'Internal', people: ['nina', 'zoe'], extra: 1 },
  { id: 'm7', day: 5, slot: 's8', title: 'Investor update', project: 'Jet', people: ['omar'], extra: 0 },
  { id: 'm8', day: 5, slot: 's17', title: 'Client demo', project: 'Orbit Studio', people: ['ava', 'sam'], extra: 2 },
]

export const PROJECTS = [
  { id: 'p1', name: 'Mazla Project', client: 'Mazla Inc.', status: 'active', progress: 72, budget: 48000, due: '2024-01-18', team: ['ava', 'leo', 'zoe'] },
  { id: 'p2', name: 'Orbit Studio redesign', client: 'Orbit Studio', status: 'active', progress: 45, budget: 32000, due: '2024-02-02', team: ['omar', 'nina'] },
  { id: 'p3', name: 'Northwind pricing', client: 'Northwind', status: 'review', progress: 90, budget: 12500, due: '2023-12-22', team: ['sam', 'ava'] },
  { id: 'p4', name: 'Helios mobile app', client: 'Helios', status: 'active', progress: 28, budget: 64000, due: '2024-03-14', team: ['leo', 'zoe', 'nina', 'omar'] },
  { id: 'p5', name: 'Lumen brand refresh', client: 'Lumen', status: 'done', progress: 100, budget: 18000, due: '2023-11-30', team: ['zoe'] },
  { id: 'p6', name: 'Atlas data portal', client: 'Atlas Corp', status: 'review', progress: 84, budget: 27000, due: '2024-01-05', team: ['sam', 'omar'] },
]

export const CLIENTS = [
  { id: 'c1', name: 'Mazla Inc.', contact: 'Ava Martin', country: 'us', deals: 14, value: 128400, status: 'active' },
  { id: 'c2', name: 'Orbit Studio', contact: 'Leo Fischer', country: 'de', deals: 9, value: 86200, status: 'active' },
  { id: 'c3', name: 'Northwind', contact: 'Sam Carter', country: 'gb', deals: 6, value: 42900, status: 'lead' },
  { id: 'c4', name: 'Helios', contact: 'Zoe Tanaka', country: 'jp', deals: 11, value: 154000, status: 'active' },
  { id: 'c5', name: 'Lumen', contact: 'Nina Rossi', country: 'in', deals: 3, value: 18000, status: 'paused' },
  { id: 'c6', name: 'Atlas Corp', contact: 'Omar Haddad', country: 'us', deals: 7, value: 63500, status: 'active' },
  { id: 'c7', name: 'Pinecone', contact: 'Ava Martin', country: 'gb', deals: 2, value: 9400, status: 'lead' },
]

export const QUOTES = [
  { id: 'Q-1042', client: 'Mazla Inc.', title: 'Onboarding revamp', amount: 18400, status: 'sent', date: '2023-12-11' },
  { id: 'Q-1041', client: 'Helios', title: 'Mobile app phase 2', amount: 42000, status: 'accepted', date: '2023-12-08' },
  { id: 'Q-1040', client: 'Northwind', title: 'Pricing workshop', amount: 6500, status: 'draft', date: '2023-12-06' },
  { id: 'Q-1039', client: 'Atlas Corp', title: 'Data portal maintenance', amount: 12800, status: 'accepted', date: '2023-12-01' },
  { id: 'Q-1038', client: 'Orbit Studio', title: 'Design system audit', amount: 9200, status: 'declined', date: '2023-11-27' },
]

export const FX_NOTIFICATIONS = [
  { id: 'f1', icon: 'chat', tone: 'peach', title: 'Slack · 16 new messages', body: '#mazla-project is buzzing', time: '1m', unread: true },
  { id: 'f2', icon: 'check', tone: 'mint', title: 'Quote Q-1041 accepted', body: 'Helios · $42,000', time: '2h', unread: true },
  { id: 'f3', icon: 'calendar', tone: 'sky', title: 'Meeting in 30 minutes', body: 'Mazla Project · Google Meet', time: '3h', unread: false },
]

/* ---------------- v29: team activity feed ---------------- */
export const ACTIVITY = [
  { id: 'a1', who: 'ava', icon: 'check', tone: 'green', text: 'moved Northwind pricing to review', ago: '12m' },
  { id: 'a2', who: 'leo', icon: 'send', tone: 'orange', text: 'sent quote Q-1042 to Mazla Inc.', ago: '1h' },
  { id: 'a3', who: 'zoe', icon: 'doc', tone: '', text: 'added notes to the Orbit redesign', ago: '3h' },
  { id: 'a4', who: 'omar', icon: 'calendar', tone: 'blue', text: 'booked the investor update', ago: '5h' },
  { id: 'a5', who: 'nina', icon: 'users', tone: '', text: 'added Pinecone as a new lead', ago: 'Yesterday' },
]

/* the feed drips one of these in every few seconds while the dashboard is open */
export const LIVE_ACTIVITY = [
  { who: 'sam', icon: 'chat', tone: 'blue', text: 'commented on Atlas data portal' },
  { who: 'zoe', icon: 'pen', tone: '', text: 'uploaded new Helios screens' },
  { who: 'leo', icon: 'check', tone: 'green', text: 'closed 3 tasks in Orbit Studio' },
  { who: 'omar', icon: 'clock', tone: '', text: 'logged 2h on Atlas data portal' },
  { who: 'nina', icon: 'chat', tone: 'blue', text: 'replied to the Lumen feedback' },
  { who: 'ava', icon: 'doc', tone: 'orange', text: 'shared the Mazla sprint brief' },
]
