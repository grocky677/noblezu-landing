/* ------------------------------------------------------------------
   Workspace settings for Jet (ported from v22's settings page and
   extended for a sales CRM). Saved settings live in small stores so
   the Profile page can read the display currency.
   ------------------------------------------------------------------ */
import { STAGES } from '../crm'
import { createStore } from './profileData'

/* ---------------- page sections (the left nav) ---------------- */
export const SECTIONS = [
  { key: 'account', label: 'Account', icon: 'user' },
  { key: 'appearance', label: 'Appearance', icon: 'sun' },
  { key: 'notify', label: 'Notifications', icon: 'bell' },
  { key: 'integrations', label: 'Integrations', icon: 'link' },
  { key: 'region', label: 'Currency & region', icon: 'globe' },
  { key: 'pipeline', label: 'Pipeline', icon: 'kanban' },
  { key: 'security', label: 'Security', icon: 'shield' },
  { key: 'danger', label: 'Danger zone', icon: 'trash' },
]

/* ---------------- notifications ---------------- */
export const NOTIFY = [
  { key: 'won', icon: 'trophy', label: 'Deal won', hint: 'Confetti for you, a ping for the whole team' },
  { key: 'assigned', icon: 'leads', label: 'Lead assigned to you', hint: 'New leads routed into your territory' },
  { key: 'due', icon: 'clock', label: 'Task due', hint: 'A nudge 30 minutes before calls and follow-ups' },
  { key: 'mentions', icon: 'comment', label: 'Mentions', hint: 'When a teammate @mentions you on a deal or note' },
  { key: 'digest', icon: 'mail', label: 'Weekly pipeline digest', hint: 'A Monday summary of what moved and what slipped' },
]

/* ---------------- display currency & region ---------------- */
export const CURRENCIES = [
  { key: 'USD', label: 'USD · US dollar', rate: 1 },
  { key: 'EUR', label: 'EUR · Euro', rate: 0.92 },
  { key: 'GBP', label: 'GBP · Pound sterling', rate: 0.79 },
  { key: 'AED', label: 'AED · UAE dirham', rate: 3.67 },
  { key: 'JPY', label: 'JPY · Japanese yen', rate: 151 },
]
export const LANGUAGES = [
  { key: 'en', label: 'English' },
  { key: 'de', label: 'Deutsch' },
  { key: 'fr', label: 'Français' },
  { key: 'es', label: 'Español' },
  { key: 'ar', label: 'العربية' },
]
export const WEEK = [
  { key: 'mon', label: 'Monday' },
  { key: 'sun', label: 'Sunday' },
]
export const FISCAL = [
  { key: 'jan', label: 'Jan', month: 0 },
  { key: 'apr', label: 'Apr', month: 3 },
  { key: 'jul', label: 'Jul', month: 6 },
  { key: 'oct', label: 'Oct', month: 9 },
]

/** Formats a USD amount in the chosen display currency. */
export function formatMoney(usd, currency = 'USD', compact = false) {
  const c = CURRENCIES.find((x) => x.key === currency) ?? CURRENCIES[0]
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: c.key,
    maximumFractionDigits: compact ? 1 : 0,
    notation: compact ? 'compact' : 'standard',
  }).format(usd * c.rate)
}

/* ---------------- saved workspace settings ---------------- */
export const DEFAULT_STAGES = STAGES.map((s) => ({ key: s.key, label: s.label, prob: s.prob }))

export const WORKSPACE_DEFAULT = {
  notify: { won: true, assigned: true, due: true, mentions: true, digest: false },
  stages: DEFAULT_STAGES,
  currency: 'USD',
  language: 'en',
  weekStart: 'mon',
  fiscal: 'jan',
  region: 'na',
}
export const WORKSPACE_FIELDS = Object.keys(WORKSPACE_DEFAULT)

export const workspaceStore = createStore('v29-workspace-1', WORKSPACE_DEFAULT)

/* ---------------- integrations & security (apply instantly) ---------------- */
export const INTEGRATIONS = [
  { key: 'gmail', name: 'Gmail', hint: 'Log every client email to the right deal' },
  { key: 'slack', name: 'Slack', hint: 'Post won deals to #sales-wins' },
  { key: 'whatsapp', name: 'WhatsApp', hint: 'Chat with clients from Messages' },
  { key: 'calendly', name: 'Calendly', hint: 'Booked demos land on the matching deal' },
  { key: 'zoom', name: 'Zoom', hint: 'Record and transcribe sales calls' },
]
export const INTEGRATIONS_DEFAULT = { gmail: true, slack: true, whatsapp: true, calendly: false, zoom: false }
export const integrationStore = createStore('v29-integrations-1', INTEGRATIONS_DEFAULT)

export const SESSIONS = [
  { id: 'se1', device: 'MacBook Pro · Chrome', place: 'New York, US', when: 'Active now', icon: 'monitor', current: true },
  { id: 'se2', device: 'iPhone 15 · Jet app', place: 'New York, US', when: '2 hours ago', icon: 'phone' },
  { id: 'se3', device: 'Windows · Edge', place: 'Boston, US', when: 'Yesterday', icon: 'monitor' },
  { id: 'se4', device: 'iPad Air · Safari', place: 'Chicago, US', when: '3 days ago', icon: 'monitor' },
]
/* sessions and 2FA reset on reload — they are demo state, not preferences */
export const securityStore = createStore('v29-security', { twoFactor: true, alerts: true, sessions: SESSIONS }, false)
