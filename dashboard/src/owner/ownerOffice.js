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
  if (status === 'requested') return 'Needs approval'
  if (status === 'proposed') return 'Waiting on customer'
  if (!status) return 'Pending'
  return String(status).slice(0, 40)
}

const DAY_KEYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']

export function addIsoDays(iso, count) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''))
  if (!match) return ''
  const utc = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])))
  utc.setUTCDate(utc.getUTCDate() + count)
  const year = utc.getUTCFullYear()
  const month = String(utc.getUTCMonth() + 1).padStart(2, '0')
  const day = String(utc.getUTCDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function weekdayIndex(iso) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''))
  if (!match) return -1
  return new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]))).getUTCDay()
}

export function startOfIsoWeek(iso) {
  const index = weekdayIndex(iso)
  if (index < 0) return ''
  const mondayOffset = index === 0 ? -6 : 1 - index
  return addIsoDays(iso, mondayOffset)
}

export function weekdayKeyFromIso(iso) {
  const index = weekdayIndex(iso)
  return index < 0 ? '' : DAY_KEYS[index]
}

export function dayKeyInZone(ms, timeZone) {
  const zone = typeof timeZone === 'string' && timeZone.trim() ? timeZone.trim() : 'America/New_York'
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: zone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(new Date(ms))
    const pick = (type) => parts.find((part) => part.type === type)?.value || ''
    const year = pick('year')
    const month = pick('month')
    const day = pick('day')
    if (!year || !month || !day) return ''
    return `${year}-${month}-${day}`
  } catch {
    return new Date(ms).toISOString().slice(0, 10)
  }
}

export function minutesInZone(ms, timeZone) {
  const zone = typeof timeZone === 'string' && timeZone.trim() ? timeZone.trim() : 'America/New_York'
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: zone,
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(new Date(ms))
    const pick = (type) => parts.find((part) => part.type === type)?.value || ''
    let hour = Number(pick('hour'))
    const minute = Number(pick('minute'))
    if (hour === 24) hour = 0
    if (!Number.isFinite(hour) || !Number.isFinite(minute)) return null
    return hour * 60 + minute
  } catch {
    return null
  }
}

function clockMinutes(value) {
  const match = /^(\d{1,2}):(\d{2})$/.exec(String(value || '').trim())
  if (!match) return null
  const hour = Number(match[1])
  const minute = Number(match[2])
  if (hour > 23 || minute > 59) return null
  return hour * 60 + minute
}

/** Open and close from the office schedule. Closed days stay closed. No hours means the grid is not ready. */
export function gridFromSchedule(schedule) {
  const hours = schedule?.hours
  if (!hours || typeof hours !== 'object') return null
  const closed = {}
  let start = null
  let end = null
  for (const key of DAY_KEYS) {
    const day = hours[key]
    const open = day && typeof day === 'object' ? clockMinutes(day.open) : null
    const close = day && typeof day === 'object' ? clockMinutes(day.close) : null
    if (open == null || close == null || close <= open) {
      closed[key] = true
      continue
    }
    closed[key] = false
    start = start == null ? open : Math.min(start, open)
    end = end == null ? close : Math.max(end, close)
  }
  if (start == null || end == null) return { startMin: 9 * 60, endMin: 17 * 60, closed, ready: false }
  return {
    startMin: Math.floor(start / 60) * 60,
    endMin: Math.ceil(end / 60) * 60,
    closed,
    ready: true,
  }
}

/** Prefer the server counts. Older calendars that omit counts are totaled from the visits. */
export function calendarSummary(body, now = Date.now()) {
  const counts = body && typeof body === 'object' ? body.counts : null
  if (counts && ['requested', 'today', 'thisWeek', 'proposed'].every((key) => Number.isFinite(Number(counts[key])))) {
    return {
      requested: Math.max(0, Math.trunc(Number(counts.requested))),
      today: Math.max(0, Math.trunc(Number(counts.today))),
      thisWeek: Math.max(0, Math.trunc(Number(counts.thisWeek))),
      proposed: Math.max(0, Math.trunc(Number(counts.proposed))),
    }
  }
  const zone = typeof body?.timezone === 'string' && body.timezone.trim() ? body.timezone.trim() : 'America/New_York'
  const visits = Array.isArray(body?.visits) ? body.visits : []
  const today = dayKeyInZone(now, zone)
  const weekStart = startOfIsoWeek(today)
  const weekEnd = weekStart ? addIsoDays(weekStart, 7) : ''
  let requested = 0
  let todayCount = 0
  let thisWeek = 0
  let proposed = 0
  for (const visit of visits) {
    if (!visit || typeof visit !== 'object') continue
    if (visit.status === 'requested') requested += 1
    if (visit.status === 'proposed') proposed += 1
    if (visit.status !== 'booked') continue
    const start = Date.parse(visit.startAt || '')
    const day = Number.isFinite(start) ? dayKeyInZone(start, zone) : String(visit.date || '')
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) continue
    if (day === today) todayCount += 1
    if (weekStart && day >= weekStart && day < weekEnd) thisWeek += 1
  }
  return { requested, today: todayCount, thisWeek, proposed }
}

export function calendarRequestedCount(body, now = Date.now()) {
  return calendarSummary(body, now).requested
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
  const body = {
    timezone: String(schedule?.timezone || '').trim(),
    slotMinutes: Number(schedule?.slotMinutes),
    bufferMinutes: Number(schedule?.bufferMinutes),
    horizonDays: Number(schedule?.horizonDays),
    hours: schedule?.hours,
    blackouts: Array.isArray(blackouts) ? blackouts : [],
    quoteFollowups: schedule?.quoteFollowups === true,
    appointmentReminders: schedule?.appointmentReminders === true,
  }
  if (typeof schedule?.requireBookingApproval === 'boolean') {
    body.requireBookingApproval = schedule.requireBookingApproval
  }
  return body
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

export function approveVisit(id) {
  return officeCall(
    ownerApi(`/api/dashboard/calendar/${encodeURIComponent(id)}/approve`),
    { method: 'POST' },
    'Could not approve that visit.',
  )
}

export function proposeVisit(id, start, note) {
  const payload = { start: Number(start) }
  const text = typeof note === 'string' ? note.trim().slice(0, 500) : ''
  if (text) payload.note = text
  return officeCall(
    ownerApi(`/api/dashboard/calendar/${encodeURIComponent(id)}/propose`),
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    },
    'Could not suggest that time.',
  )
}

export function declineVisit(id) {
  return officeCall(
    ownerApi(`/api/dashboard/calendar/${encodeURIComponent(id)}/decline`),
    { method: 'POST' },
    'Could not decline that request.',
  )
}
