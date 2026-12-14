import { ownerFetch } from '../../../src/ownerApi.ts'
import { ownerApi } from '../../../src/ownerSession.ts'

/** Owner office calls. The Gmail app password is a request body only. Never log it or write it to storage. */

export const WEEKDAYS = [
  ['sun', 'Sunday'],
  ['mon', 'Monday'],
  ['tue', 'Tuesday'],
  ['wed', 'Wednesday'],
  ['thu', 'Thursday'],
  ['fri', 'Friday'],
  ['sat', 'Saturday'],
]

export function appPasswordCompact(value) {
  return String(value || '').replace(/\s+/g, '')
}

export function appPasswordReady(value) {
  return /^[a-zA-Z0-9]{16}$/.test(appPasswordCompact(value))
}

export function gmailStatusLabel(gmail) {
  if (gmail?.status === 'connected' && gmail.address) return `Connected as ${gmail.address}`
  if (gmail?.status === 'needs_attention') return 'Needs attention'
  return 'Not connected'
}

export function gmailStatusClass(gmail) {
  if (gmail?.status === 'connected') return 'is-approved'
  if (gmail?.status === 'needs_attention') return 'is-hold'
  return 'is-neutral'
}

export function safeOfficeError(message, secret = '') {
  const fallback = 'Something went wrong. Try again.'
  const text = typeof message === 'string' ? message.replace(/\s+/g, ' ').trim() : ''
  if (!text || text.length > 240) return fallback
  const compact = appPasswordCompact(secret)
  if (secret && text.includes(String(secret))) return fallback
  if (compact && text.includes(compact)) return fallback
  return text
}

export function isUpcomingVisit(visit, now = Date.now()) {
  if (!visit || visit.status !== 'booked') return false
  const start = Date.parse(visit.startAt || '')
  if (Number.isFinite(start)) return start >= now
  const day = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(visit.date || ''))
  if (!day) return true
  const end = new Date(Number(day[1]), Number(day[2]) - 1, Number(day[3]), 23, 59, 59, 999)
  return end.getTime() >= now
}

export function visitWhen(visit) {
  if (visit?.timeLabel) return String(visit.timeLabel)
  return [visit?.date, visit?.window].filter(Boolean).join(' · ')
}

export function visitStatusLabel(status) {
  if (status === 'booked') return 'Booked'
  if (status === 'cancelled') return 'Cancelled'
  if (!status) return 'Pending'
  return String(status).slice(0, 40)
}

function isRealDay(iso) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso)
  if (!match) return false
  const year = Number(match[1])
  const month = Number(match[2])
  const date = Number(match[3])
  const utc = new Date(Date.UTC(year, month - 1, date))
  return utc.getUTCFullYear() === year && utc.getUTCMonth() === month - 1 && utc.getUTCDate() === date
}

/** One YYYY-MM-DD per line. Blank lines are ignored. */
export function parseBlackoutLines(text) {
  const out = []
  for (const line of String(text || '').split(/\n+/)) {
    const item = line.trim()
    if (!item) continue
    if (!isRealDay(item) || out.length >= 366) return { ok: false, error: 'Blackout dates must be YYYY-MM-DD.' }
    if (!out.includes(item)) out.push(item)
  }
  return { ok: true, blackouts: out.sort() }
}

/** PUT /api/dashboard/office body. Omitted server fields are not invented here. */
export function officeScheduleBody(schedule, blackouts = schedule?.blackouts) {
  return {
    timezone: String(schedule?.timezone || '').trim(),
    slotMinutes: Number(schedule?.slotMinutes),
    bufferMinutes: Number(schedule?.bufferMinutes),
    horizonDays: Number(schedule?.horizonDays),
    hours: schedule?.hours,
    blackouts: Array.isArray(blackouts) ? blackouts : [],
    quoteFollowups: schedule?.quoteFollowups === true,
    appointmentReminders: schedule?.appointmentReminders === true,
  }
}

async function readJson(response) {
  try {
    return await response.json()
  } catch {
    return {}
  }
}

async function officeCall(url, init, fallback) {
  try {
    const response = await ownerFetch(url, init)
    const body = await readJson(response)
    if (!response.ok) return { ok: false, error: body.error || fallback, status: response.status }
    return { ok: true, body }
  } catch {
    return { ok: false, error: 'Could not reach Jet. Try again.', status: 0 }
  }
}

export function loadOffice() {
  return officeCall(ownerApi('/api/dashboard/office'), { method: 'GET' }, 'Could not load settings.')
}

export function connectGmail(gmail, appPassword) {
  return officeCall(
    ownerApi('/api/dashboard/gmail'),
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ gmail, appPassword }),
    },
    'Could not connect Gmail.',
  )
}

export function disconnectGmail() {
  return officeCall(ownerApi('/api/dashboard/gmail/disconnect'), { method: 'POST' }, 'Could not disconnect Gmail.')
}

export function saveOffice(schedule) {
  return officeCall(
    ownerApi('/api/dashboard/office'),
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(schedule),
    },
    'Could not save hours.',
  )
}

export function loadCalendar() {
  return officeCall(ownerApi('/api/dashboard/calendar'), { method: 'GET' }, 'Could not load appointments.')
}

export function loadSlots() {
  return officeCall(ownerApi('/api/dashboard/calendar/slots'), { method: 'GET' }, 'Could not load open times.')
}

export function cancelAppointment(id) {
  return officeCall(
    ownerApi(`/api/dashboard/calendar/${encodeURIComponent(id)}/cancel`),
    { method: 'POST' },
    'Could not cancel that appointment.',
  )
}

export function rescheduleAppointment(id, start) {
  return officeCall(
    ownerApi(`/api/dashboard/calendar/${encodeURIComponent(id)}/reschedule`),
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ start }),
    },
    'Could not reschedule that appointment.',
  )
}
