/* ------------------------------------------------------------------
   Messages (ported from v22): Daniel Reed's inbox — client contacts at
   CRM accounts plus teammates. The contact list is shared with Calls.
   ------------------------------------------------------------------ */
import { TEAM } from '../data'
import { countryOf } from '../crm'

const face = (g, n) => `https://randomuser.me/api/portraits/${g}/${n}.jpg`

/** 'Today', 'Yesterday', then weekday names counted back from today. */
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const TODAY = new Date().getDay()
export const ago = (n) => (n === 0 ? 'Today' : n === 1 ? 'Yesterday' : WEEKDAYS[(TODAY - n + 7) % 7])
const D2 = ago(2)
const D3 = ago(3)
const D4 = ago(4)

/** Local time zone per CRM country code, for the “local time” line. */
const ZONES = { us: 'America/New_York', gb: 'Europe/London', de: 'Europe/Berlin', jp: 'Asia/Tokyo', in: 'Asia/Kolkata', ca: 'America/Toronto', fr: 'Europe/Paris', nl: 'Europe/Amsterdam', ae: 'Asia/Dubai', br: 'America/Sao_Paulo' }

/* Client contacts. `deal` names the opportunity they're on, matched against
   the live pipeline (falls back to the account's biggest open deal). */
const CLIENTS = {
  marcus: { name: 'Marcus Bell', role: 'VP Sales', company: 'Mazla Inc.', photo: face('men', 43), hue: 210, phone: '+1 415 555 0187', deal: 'Support renewal', online: true },
  priya: { name: 'Priya Shah', role: 'Head of Operations', company: 'Helios', photo: face('women', 65), hue: 18, phone: '+81 3 5550 0142', deal: 'Mobile app build', online: true },
  lena: { name: 'Lena Vogel', role: 'Product Lead', company: 'Orbit Studio', photo: face('women', 49), hue: 300, phone: '+49 30 5550 0193', deal: 'Brand refresh', online: false },
  james: { name: 'James Whitaker', role: 'Procurement Manager', company: 'Northwind', photo: face('men', 64), hue: 150, phone: '+44 20 5550 0114', deal: 'Training workshop', online: false },
  hannah: { name: 'Hannah Kim', role: 'CTO', company: 'Vertex Labs', photo: face('women', 79), hue: 260, phone: '+1 646 555 0129', deal: 'API integration', online: true },
  tobias: { name: 'Tobias Krüger', role: 'IT Director', company: 'Quanta Systems', photo: face('men', 85), hue: 40, phone: '+49 89 5550 0177', deal: 'Mobile app build', online: false },
  olivia: { name: 'Olivia Grant', role: 'Marketing Director', company: 'Brightline Media', photo: face('women', 29), hue: 330, phone: '+1 312 555 0166', deal: 'Mobile app build', online: false },
  ellen: { name: 'Ellen Park', role: 'COO', company: 'Bluebird Health', photo: face('women', 50), hue: 190, phone: '+1 416 555 0108', deal: 'Mobile app build', online: true },
  ryan: { name: 'Ryan Cole', role: 'Head of Data', company: 'Atlas Corp', photo: face('men', 41), hue: 90, phone: '+1 212 555 0151', deal: 'Training workshop', online: false },
}

/* Teammates reuse the Jet team (photos, hues) from data.js. */
const TEAMMATES = {
  ava: { role: 'Account Executive', phone: '+1 415 555 0101' },
  leo: { role: 'Sales Development Rep', phone: '+1 415 555 0102' },
  omar: { role: 'Sales Engineer', phone: '+1 415 555 0103' },
  nina: { role: 'Customer Success Manager', phone: '+1 415 555 0104' },
  zoe: { role: 'Account Executive', phone: '+1 415 555 0105' },
  sam: { role: 'Account Executive', phone: '+1 415 555 0106' },
}

const slug = (s) => s.toLowerCase().replace(/[^a-z]/g, '')

export const CONTACTS = {
  ...Object.fromEntries(
    Object.entries(CLIENTS).map(([id, c]) => {
      const country = countryOf(c.company)
      return [id, { id, kind: 'client', ...c, country, zone: ZONES[country], email: `${c.name.split(' ')[0].toLowerCase()}@${slug(c.company)}.com` }]
    }),
  ),
  ...Object.fromEntries(
    Object.entries(TEAMMATES).map(([id, t]) => [
      id,
      { id, kind: 'team', face: id, name: TEAM[id].name, hue: TEAM[id].hue, photo: TEAM[id].photo, company: 'Jet sales team', country: 'us', zone: ZONES.us, email: `${id}@jet.team`, ...t },
    ]),
  ),
}

/* Conversations, newest first. `day` drives the date separators in the thread. */
export const CHATS = [
  {
    id: 'marcus',
    unread: 2,
    messages: [
      { from: 'them', day: 'Yesterday', time: '4:12 PM', text: 'Hi Daniel — finance signed off on the renewal budget for next year.' },
      { from: 'me', day: 'Yesterday', time: '4:20 PM', text: 'Great news! I’ll send the updated order form with the 3-year option.' },
      { from: 'them', day: 'Today', time: '10:31 AM', text: 'Thanks. Quick one: can we add 15 seats mid-term without re-papering the contract?' },
      { from: 'me', day: 'Today', time: '10:35 AM', text: 'Yes — seat expansions co-term to the renewal date at the same per-seat price.' },
      { from: 'them', day: 'Today', time: '10:41 AM', text: 'Perfect. Here’s the redline from our legal team.', file: { name: 'Mazla_Renewal_OrderForm_v2.pdf', size: '1.2 MB' } },
      { from: 'them', day: 'Today', time: '10:42 AM', text: 'If that looks fine on your side, we can sign by Friday 🙌' },
    ],
  },
  {
    id: 'ava',
    unread: 0,
    messages: [
      { from: 'them', day: 'Today', time: '9:58 AM', text: 'Helios moved the negotiation call to 2:30 — can you join?' },
      { from: 'me', day: 'Today', time: '10:04 AM', text: 'Yes, I’ll be there. Bring the multi-year pricing sheet.' },
      { from: 'them', day: 'Today', time: '10:06 AM', text: 'Already in the deck 👍' },
    ],
  },
  {
    id: 'priya',
    unread: 1,
    messages: [
      { from: 'me', day: 'Yesterday', time: '5:40 PM', text: 'Hi Priya, attached is the phased plan for the app build we discussed.', file: { name: 'Helios_AppBuild_Phases.pdf', size: '860 KB' } },
      { from: 'them', day: 'Today', time: '9:47 AM', text: 'Our board approved phase 1. Can we walk through the payment milestones on today’s call?' },
    ],
  },
  {
    id: 'leo',
    unread: 1,
    messages: [
      { from: 'them', day: 'Today', time: '9:20 AM', text: 'Booked a discovery call with Vertex Labs for tomorrow 🎉' },
      { from: 'them', day: 'Today', time: '9:21 AM', text: 'Their CTO wants to see the API integration live — can you take it with Omar?' },
    ],
  },
  {
    id: 'lena',
    unread: 0,
    messages: [
      { from: 'me', day: 'Yesterday', time: '3:05 PM', text: 'Thanks for the time on the demo, Lena. The recording and our proposal are attached.', file: { name: 'Orbit_BrandRefresh_Proposal.pdf', size: '2.4 MB' } },
      { from: 'them', day: 'Yesterday', time: '6:18 PM', text: 'Got it — the team loved the asset library. I’ll share feedback by Monday.' },
    ],
  },
  {
    id: 'hannah',
    unread: 0,
    messages: [
      { from: 'them', day: D2, time: '11:12 AM', text: 'Do you have API docs we can review before the technical deep-dive?' },
      { from: 'me', day: D2, time: '11:30 AM', text: 'Sending them now, plus a sandbox key so your team can try the webhooks.' },
    ],
  },
  {
    id: 'james',
    unread: 0,
    messages: [
      { from: 'them', day: D2, time: '2:44 PM', text: 'Could you resend the training workshop quote with the 10% multi-team discount applied?' },
      { from: 'me', day: D2, time: '2:51 PM', text: 'Of course — the revised quote is on its way this afternoon.' },
    ],
  },
  {
    id: 'nina',
    unread: 0,
    messages: [
      { from: 'them', day: D3, time: '4:30 PM', text: 'Bluebird Health finished onboarding — their ops team gave us a 9 on NPS 🙌' },
      { from: 'me', day: D3, time: '4:36 PM', text: 'Amazing work! Let’s ask them for a case study.' },
    ],
  },
  {
    id: 'tobias',
    unread: 0,
    messages: [{ from: 'them', day: D3, time: '10:15 AM', text: 'The proposal looks solid. Can we get a migration timeline before the procurement review?' }],
  },
  {
    id: 'olivia',
    unread: 0,
    messages: [{ from: 'them', day: D4, time: '7:02 PM', text: 'We’d like to lock in the multi-year discount before our Q1 budgets close.' }],
  },
]

/* Auto-replies — clients sound like buyers, teammates like the sales floor. */
export const REPLIES = {
  client: [
    'Thanks, Daniel — I’ll share this with our procurement team.',
    'Sounds good. Could you send over a calendar invite?',
    'Perfect, that works for us 👍',
    'Let me check with finance and get back to you today.',
    'Great — can you include the updated pricing in the proposal?',
  ],
  team: ['On it 👍', 'Nice! I’ll update the deal in the pipeline.', 'Sounds good — I’ll join the call.', 'Got it, adding a follow-up task now.', 'Love it — let’s close this one 🚀'],
}
