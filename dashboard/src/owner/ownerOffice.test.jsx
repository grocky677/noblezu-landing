import { readFileSync } from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axe } from 'vitest-axe'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { releaseOwnerIntake } from '../../../src/liveIntake.ts'
import { rememberOwnerForTests } from '../../../src/ownerSession.ts'
import { OwnerAppointments, OwnerEmail, OwnerFollowups, OwnerHours } from './OwnerOffice'
import OwnerApp from './OwnerApp'
import { addIsoDays, appPasswordReady, calendarSummary, dayKeyInZone, gridFromSchedule, minutesInZone, officeScheduleBody, parseBlackoutLines } from './ownerOffice'

const API = 'https://visual-intake-demo.onrender.com'
const SECRET = 'abcd efgh ijkl mnop'

const schedule = {
  timezone: 'America/New_York',
  slotMinutes: 60,
  bufferMinutes: 0,
  horizonDays: 30,
  hours: {
    sun: null,
    mon: { open: '08:00', close: '17:00' },
    tue: { open: '08:00', close: '17:00' },
    wed: { open: '08:00', close: '17:00' },
    thu: { open: '08:00', close: '17:00' },
    fri: { open: '08:00', close: '17:00' },
    sat: null,
  },
  blackouts: ['2026-12-25'],
  quoteFollowups: true,
  appointmentReminders: true,
}

function json(status, body, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  })
}

function header(init, name) {
  return new Headers(init?.headers).get(name)
}

describe('office schedule helpers', () => {
  it('builds the PUT body from the contract', () => {
    expect(officeScheduleBody(schedule).requireBookingApproval).toBeUndefined()
    expect(officeScheduleBody({ ...schedule, requireBookingApproval: false }).requireBookingApproval).toBe(false)
    expect(officeScheduleBody(schedule)).toEqual({
      timezone: 'America/New_York',
      slotMinutes: 60,
      bufferMinutes: 0,
      horizonDays: 30,
      hours: schedule.hours,
      blackouts: ['2026-12-25'],
      quoteFollowups: true,
      appointmentReminders: true,
    })
    expect(parseBlackoutLines('2026-12-25\n\n2026-01-01')).toEqual({ ok: true, blackouts: ['2026-01-01', '2026-12-25'] })
    expect(parseBlackoutLines('yesterday').ok).toBe(false)
    expect(appPasswordReady(SECRET)).toBe(true)
    expect(appPasswordReady('short')).toBe(false)
  })
})

describe('owner office screens', () => {
  let gmail
  let visits
  let slots

  beforeEach(() => {
    gmail = { status: 'not_connected', address: '', attention: '' }
    visits = [
      {
        estimateId: 'est_ada',
        customerName: 'Ada Lovelace',
        email: 'ada@example.com',
        status: 'booked',
        date: '2099-12-16',
        window: '',
        startAt: '2099-12-16T14:00:00.000Z',
        endAt: '2099-12-16T15:00:00.000Z',
        timeLabel: 'Wed, Dec 16 · 9:00 AM–10:00 AM',
        notes: 'Gate code 12',
      },
      {
        estimateId: 'est_old',
        customerName: 'Past Customer',
        email: 'past@example.com',
        status: 'cancelled',
        date: '2020-01-02',
        window: 'morning',
        startAt: '2020-01-02T14:00:00.000Z',
        endAt: '2020-01-02T15:00:00.000Z',
        timeLabel: 'Thu, Jan 2 · 9:00 AM–10:00 AM',
        notes: '',
      },
    ]
    slots = [{ start: Date.parse('2099-12-16T16:00:00.000Z'), end: Date.parse('2099-12-16T17:00:00.000Z'), label: 'Wed, Dec 16 · 11:00 AM–12:00 PM', day: '2099-12-16' }]
    rememberOwnerForTests({
      ownerId: 'testco',
      ownerName: 'Test Plumbing Co',
      email: 'owner@example.com',
      csrfToken: 'csrf-testco',
    })
    vi.spyOn(console, 'log').mockImplementation(() => {})
    vi.spyOn(console, 'info').mockImplementation(() => {})
    vi.spyOn(console, 'debug').mockImplementation(() => {})
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url, init) => {
        const target = new URL(String(url), API)
        const method = String(init?.method || 'GET').toUpperCase()
        const path = target.pathname
        if (path.endsWith('/estimates')) return json(200, { estimates: [] })
        if (path === '/api/dashboard/office' && method === 'GET') return json(200, { gmail, schedule })
        if (path === '/api/dashboard/office' && method === 'PUT') {
          const body = JSON.parse(init.body)
          return json(200, { gmail, schedule: { ...schedule, ...body, hours: body.hours } })
        }
        if (path === '/api/dashboard/gmail' && method === 'POST') {
          const body = JSON.parse(init.body)
          if (!appPasswordReady(body.appPassword)) return json(400, { error: 'Enter the 16-character Gmail app password. Spaces are removed automatically.' })
          gmail = { status: 'connected', address: String(body.gmail).trim().toLowerCase(), attention: '' }
          return json(200, { gmail, schedule })
        }
        if (path === '/api/dashboard/gmail/disconnect' && method === 'POST') {
          gmail = { status: 'not_connected', address: '', attention: '' }
          return json(200, { gmail, schedule })
        }
        if (path === '/api/dashboard/calendar' && method === 'GET') return json(200, { timezone: 'America/New_York', visits })
        if (path === '/api/dashboard/calendar/slots') return json(200, { slots })
        if (method === 'POST' && path.endsWith('/cancel')) {
          const id = decodeURIComponent(path.split('/').at(-2))
          visits = visits.map((visit) => (visit.estimateId === id ? { ...visit, status: 'cancelled' } : visit))
          return json(200, { timezone: 'America/New_York', visits })
        }
        if (method === 'POST' && path.endsWith('/reschedule')) {
          const id = decodeURIComponent(path.split('/').at(-2))
          const body = JSON.parse(init.body)
          visits = visits.map((visit) =>
            visit.estimateId === id ? { ...visit, timeLabel: 'Wed, Dec 16 · 11:00 AM–12:00 PM', startAt: new Date(body.start).toISOString() } : visit,
          )
          return json(200, { timezone: 'America/New_York', visits })
        }
        return json(404, { error: 'Not found' })
      }),
    )
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
    localStorage.clear()
    sessionStorage.clear()
  })

  function calls(method, pathPart) {
    return vi.mocked(fetch).mock.calls.filter(([url, init]) => {
      const target = String(url)
      const used = String(init?.method || 'GET').toUpperCase()
      return used === method && target.includes(pathPart)
    })
  }

  it('connects Gmail with a test send and does not keep the app password', async () => {
    const user = userEvent.setup()
    render(<OwnerEmail />)
    expect(await screen.findByTestId('gmail-status')).toHaveTextContent('Not connected')
    expect(screen.getByTestId('gmail-fallback')).toHaveTextContent(/sent from Jet/)
    expect(screen.getByRole('link', { name: 'App passwords' })).toHaveAttribute('href', 'https://myaccount.google.com/apppasswords')
    const password = screen.getByTestId('gmail-app-password')
    expect(password).toHaveAttribute('type', 'password')
    expect(password).toHaveAttribute('autocomplete', 'off')
    await user.type(screen.getByTestId('gmail-address'), 'Owner@Gmail.com')
    await user.type(password, SECRET)
    await user.click(screen.getByTestId('gmail-connect'))
    expect(await screen.findByTestId('gmail-note')).toHaveTextContent('Test email sent. Gmail is connected.')
    expect(screen.getByTestId('gmail-status')).toHaveTextContent('Connected as owner@gmail.com')
    expect(password).toHaveValue('')
    expect(document.body.textContent).not.toContain(SECRET)
    expect(JSON.stringify(localStorage)).not.toContain('abcdefghijklmnop')
    expect(JSON.stringify(sessionStorage)).not.toContain('abcdefghijklmnop')
    const posted = calls('POST', '/api/dashboard/gmail')
    expect(posted).toHaveLength(1)
    expect(posted[0][0]).toBe(`${API}/api/dashboard/gmail`)
    expect(String(posted[0][0])).not.toContain('ownerId')
    expect(posted[0][1].credentials).toBe('include')
    expect(header(posted[0][1], 'X-Jet-CSRF')).toBe('csrf-testco')
    expect(header(posted[0][1], 'Content-Type')).toBe('application/json')
    expect(JSON.parse(posted[0][1].body)).toEqual({ gmail: 'Owner@Gmail.com', appPassword: SECRET })
    for (const spy of ['log', 'info', 'debug', 'warn', 'error']) {
      expect(console[spy].mock.calls.flat().join(' ')).not.toContain(SECRET)
    }
    const results = await axe(screen.getByTestId('gmail-card'))
    expect(results).toHaveNoViolations()
  })

  it('sends another test on the same connect route, then disconnects', async () => {
    const user = userEvent.setup()
    render(<OwnerEmail />)
    await screen.findByTestId('gmail-status')
    await user.type(screen.getByTestId('gmail-address'), 'owner@gmail.com')
    await user.type(screen.getByTestId('gmail-app-password'), SECRET)
    await user.click(screen.getByTestId('gmail-test'))
    expect(await screen.findByTestId('gmail-note')).toHaveTextContent('Test email sent to your Gmail.')
    expect(screen.getByTestId('gmail-app-password')).toHaveValue('')
    await user.click(screen.getByTestId('gmail-disconnect'))
    await user.click(screen.getByTestId('gmail-disconnect-confirm'))
    expect(await screen.findByTestId('gmail-status')).toHaveTextContent('Not connected')
    const disconnect = calls('POST', '/gmail/disconnect')
    expect(disconnect).toHaveLength(1)
    expect(disconnect[0][1].body).toBeUndefined()
    expect(header(disconnect[0][1], 'X-Jet-CSRF')).toBe('csrf-testco')
    expect(disconnect[0][1].credentials).toBe('include')
  })

  it('shows needs attention without asking the browser to store a password', async () => {
    gmail = { status: 'needs_attention', address: 'owner@gmail.com', attention: 'Gmail rejected the app password. Reconnect Gmail in Settings.' }
    render(<OwnerEmail />)
    expect(await screen.findByTestId('gmail-status')).toHaveTextContent('Needs attention')
    expect(screen.getByTestId('gmail-attention')).toHaveTextContent('Gmail rejected the app password')
    expect(screen.getByTestId('gmail-address-line')).toHaveTextContent('Connected as owner@gmail.com')
  })

  it('saves hours with PUT, including buffer, horizon, and blackouts', async () => {
    const user = userEvent.setup()
    render(<OwnerHours />)
    expect(await screen.findByTestId('hours-slot')).toHaveValue(60)
    expect(screen.getByTestId('hours-buffer')).toHaveValue(0)
    expect(screen.getByTestId('hours-horizon')).toHaveValue(30)
    expect(screen.getByTestId('hours-blackouts')).toHaveValue('2026-12-25')
    await user.click(within(screen.getByTestId('hours-day-sun')).getByRole('checkbox'))
    await user.clear(screen.getByTestId('hours-buffer'))
    await user.type(screen.getByTestId('hours-buffer'), '15')
    await user.clear(screen.getByTestId('hours-blackouts'))
    await user.type(screen.getByTestId('hours-blackouts'), '2026-01-01{enter}2026-12-25')
    await user.click(screen.getByTestId('hours-save'))
    expect(await screen.findByTestId('hours-note')).toHaveTextContent('Hours saved.')
    const saved = calls('PUT', '/api/dashboard/office')
    expect(saved).toHaveLength(1)
    expect(saved[0][1].credentials).toBe('include')
    expect(header(saved[0][1], 'X-Jet-CSRF')).toBe('csrf-testco')
    expect(header(saved[0][1], 'Content-Type')).toBe('application/json')
    expect(JSON.parse(saved[0][1].body)).toEqual({
      ...officeScheduleBody(schedule),
      bufferMinutes: 15,
      hours: { ...schedule.hours, sun: { open: '08:00', close: '17:00' } },
      blackouts: ['2026-01-01', '2026-12-25'],
    })
  })

  it('refuses a blackout that is not a real date', async () => {
    const user = userEvent.setup()
    render(<OwnerHours />)
    await screen.findByTestId('hours-blackouts')
    await user.clear(screen.getByTestId('hours-blackouts'))
    await user.type(screen.getByTestId('hours-blackouts'), 'yesterday')
    await user.click(screen.getByTestId('hours-save'))
    expect(await screen.findByTestId('hours-error')).toHaveTextContent('YYYY-MM-DD')
    expect(calls('PUT', '/api/dashboard/office')).toHaveLength(0)
  })

  it('saves follow-up toggles on the office schedule', async () => {
    const user = userEvent.setup()
    render(<OwnerFollowups />)
    const reminders = await screen.findByTestId('followups-reminders')
    expect(within(reminders).getByRole('checkbox')).toBeChecked()
    await user.click(within(reminders).getByRole('checkbox'))
    await user.click(screen.getByTestId('followups-save'))
    expect(await screen.findByTestId('followups-note')).toHaveTextContent('Follow-up emails saved.')
    const saved = calls('PUT', '/api/dashboard/office')
    expect(JSON.parse(saved[0][1].body)).toMatchObject({
      quoteFollowups: true,
      appointmentReminders: false,
      slotMinutes: 60,
      bufferMinutes: 0,
      horizonDays: 30,
    })
    expect(header(saved[0][1], 'X-Jet-CSRF')).toBe('csrf-testco')
  })

  it('lists upcoming exact times and can cancel or reschedule', async () => {
    const user = userEvent.setup()
    render(<OwnerAppointments />)
    const card = await screen.findByTestId('appointment-card')
    expect(card).toHaveTextContent('Ada Lovelace')
    expect(card).toHaveTextContent('Wed, Dec 16 · 9:00 AM–10:00 AM')
    expect(card).toHaveTextContent('Booked')
    expect(card).toHaveTextContent('Gate code 12')
    expect(screen.queryByText('Past Customer')).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'ada@example.com' })).toHaveAttribute('href', 'mailto:ada@example.com')
    await user.selectOptions(screen.getByTestId('appointment-slot'), String(slots[0].start))
    await user.click(screen.getByTestId('appointment-reschedule'))
    expect(await screen.findByTestId('appointments-note')).toHaveTextContent('Appointment rescheduled.')
    const moved = calls('POST', '/reschedule')
    expect(moved).toHaveLength(1)
    expect(moved[0][0]).toBe(`${API}/api/dashboard/calendar/est_ada/reschedule`)
    expect(JSON.parse(moved[0][1].body)).toEqual({ start: slots[0].start })
    expect(header(moved[0][1], 'X-Jet-CSRF')).toBe('csrf-testco')
    expect(moved[0][1].credentials).toBe('include')
    await user.click(screen.getByTestId('appointment-cancel'))
    await user.click(screen.getByTestId('appointment-cancel-confirm'))
    expect(await screen.findByTestId('appointments-note')).toHaveTextContent('Appointment cancelled.')
    expect(screen.getByTestId('appointments-empty')).toBeInTheDocument()
    const cancelled = calls('POST', '/cancel')
    expect(cancelled[0][0]).toBe(`${API}/api/dashboard/calendar/est_ada/cancel`)
    expect(cancelled[0][1].body).toBeUndefined()
    const results = await axe(screen.getByTestId('appointments-view'))
    expect(results).toHaveNoViolations()
    expect(screen.getByTestId('appointments-bookings-link')).toHaveAttribute('href', '#/bookings')
  })

  it('saves the booking approval switch with the hours', async () => {
    const user = userEvent.setup()
    render(<OwnerHours />)
    const approval = await screen.findByTestId('hours-approval')
    expect(within(approval).getByRole('checkbox')).toBeChecked()
    await user.click(within(approval).getByRole('checkbox'))
    await user.click(screen.getByTestId('hours-save'))
    expect(await screen.findByTestId('hours-note')).toHaveTextContent('Hours saved.')
    const saved = calls('PUT', '/api/dashboard/office')
    expect(JSON.parse(saved.at(-1)[1].body).requireBookingApproval).toBe(false)
  })
})

describe('dashboard navigation', () => {
  beforeEach(() => {
    rememberOwnerForTests({
      ownerId: 'testco',
      ownerName: 'Test Plumbing Co',
      email: 'owner@example.com',
      csrfToken: 'csrf-testco',
    })
    window.history.replaceState(null, '', '/dashboard/#/settings/email')
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url) => {
        const path = new URL(String(url), API).pathname
        if (path === '/api/dashboard/office') {
          return json(200, { gmail: { status: 'not_connected', address: '', attention: '' }, schedule })
        }
        if (path === '/api/dashboard/calendar') return json(200, { timezone: 'America/New_York', visits: [] })
        if (path === '/api/dashboard/calendar/slots') return json(200, { slots: [] })
        return json(200, { estimates: [] })
      }),
    )
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('opens Email from settings and Appointments from the side nav', async () => {
    const user = userEvent.setup()
    render(<OwnerApp />)
    expect(await screen.findByTestId('gmail-card')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Connect your Gmail' })).toBeInTheDocument()
    await user.click(screen.getByTestId('nav-appointments'))
    expect(await screen.findByTestId('appointments-empty')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Appointments' })).toBeInTheDocument()
  })
})

function zonedTime(iso, hour, minute, timeZone) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso)
  const year = Number(match[1])
  const month = Number(match[2])
  const date = Number(match[3])
  let utc = Date.UTC(year, month - 1, date, hour, minute)
  for (let i = 0; i < 6; i += 1) {
    const gotDay = dayKeyInZone(utc, timeZone)
    const gotMin = minutesInZone(utc, timeZone)
    if (gotDay === iso && gotMin === hour * 60 + minute) return utc
    const dayShift = gotDay === iso ? 0 : gotDay < iso ? 24 * 60 : -24 * 60
    utc += (dayShift + (hour * 60 + minute - gotMin)) * 60_000
  }
  return utc
}

const openWeek = {
  sun: { open: '09:00', close: '17:00' },
  mon: { open: '09:00', close: '17:00' },
  tue: { open: '09:00', close: '17:00' },
  wed: { open: '09:00', close: '17:00' },
  thu: { open: '09:00', close: '17:00' },
  fri: { open: '09:00', close: '17:00' },
  sat: { open: '09:00', close: '17:00' },
}

describe('booking calendar contract', () => {
  it('reads counts from the server and falls back to visits', () => {
    expect(calendarSummary({ counts: { requested: 2, today: 1, thisWeek: 4, proposed: 3 } })).toEqual({
      requested: 2,
      today: 1,
      thisWeek: 4,
      proposed: 3,
    })
    const zone = 'America/New_York'
    const today = dayKeyInZone(Date.now(), zone)
    const start = new Date(zonedTime(today, 15, 0, zone)).toISOString()
    expect(
      calendarSummary(
        {
          timezone: zone,
          visits: [
            { status: 'requested', startAt: start },
            { status: 'proposed', startAt: start },
            { status: 'booked', startAt: start },
            { status: 'cancelled', startAt: start },
          ],
        },
        Date.now(),
      ),
    ).toEqual({ requested: 1, today: 1, thisWeek: 1, proposed: 1 })
  })

  it('builds the week grid from office hours and keeps closed days closed', () => {
    expect(gridFromSchedule(schedule)).toMatchObject({
      startMin: 8 * 60,
      endMin: 17 * 60,
      ready: true,
      closed: { sun: true, sat: true, mon: false, fri: false },
    })
    expect(gridFromSchedule(null)).toBeNull()
    expect(gridFromSchedule({ hours: { sun: null, mon: null, tue: null, wed: null, thu: null, fri: null, sat: null } }).ready).toBe(false)
  })
})

describe('booking approval screen', () => {
  let visits
  let slots
  let counts
  let approveStatus
  let estimates

  beforeEach(() => {
    const zone = 'America/New_York'
    const today = dayKeyInZone(Date.now(), zone)
    const start = zonedTime(today, 15, 0, zone)
    const later = zonedTime(addIsoDays(today, 1), 10, 0, zone)
    approveStatus = 200
    counts = { requested: 2, today: 1, thisWeek: 1, proposed: 0 }
    visits = [
      {
        estimateId: 'est_hannah',
        customerName: 'Hannah Cole',
        email: 'hannah@example.com',
        phone: '555-010-0199',
        status: 'requested',
        date: today,
        window: '',
        startAt: new Date(start).toISOString(),
        endAt: new Date(start + 60 * 60 * 1000).toISOString(),
        timeLabel: 'Today · 3:00 PM–4:00 PM',
        notes: '',
        jobTitle: 'Water heater',
        address: '12 Oak Street, Buffalo, NY',
        quoteTotal: 480,
        requestedAt: new Date(start - 60 * 60 * 1000).toISOString(),
        proposal: null,
        customerNote: 'Please use the side door',
      },
      {
        estimateId: 'est_xss',
        customerName: '<img src=x onerror=alert(1)>',
        email: 'javascript:alert(1)',
        phone: 'javascript:alert(1)',
        status: 'requested',
        date: today,
        window: '',
        startAt: new Date(later).toISOString(),
        endAt: new Date(later + 60 * 60 * 1000).toISOString(),
        timeLabel: 'Tomorrow · 10:00 AM–11:00 AM',
        notes: '',
        jobTitle: 'Drain',
        address: '9 Elm Street',
        quoteTotal: 90,
        requestedAt: new Date().toISOString(),
        proposal: null,
        customerNote: '',
      },
    ]
    slots = [{ start: zonedTime(addIsoDays(today, 2), 11, 0, zone), end: zonedTime(addIsoDays(today, 2), 12, 0, zone), label: 'Open slot · 11:00 AM–12:00 PM', day: addIsoDays(today, 2) }]
    estimates = [
      {
        id: 'est_booked',
        createdAt: '2026-12-01T15:04:00.000Z',
        status: 'booked',
        trade: 'Plumbing',
        customerName: 'Owen Booked',
        phone: '555-010-0100',
        email: 'owen@example.com',
        address: '4 Main Street',
        equipment: 'Sink',
        issueTitle: 'Leak',
        issueSummary: 'The pipe drips.',
        lineItems: [{ id: 'line', label: 'Labor', description: 'Visit', price: 120 }],
        total: 120,
        booking: { status: 'booked', date: '2099-12-16', window: 'morning', notes: 'Dog in the yard', token: 'tok' },
      },
    ]
    rememberOwnerForTests({
      ownerId: 'testco',
      ownerName: 'Test Plumbing Co',
      email: 'owner@example.com',
      csrfToken: 'csrf-testco',
    })
    window.history.replaceState(null, '', '/dashboard/#/bookings?request=est_hannah')
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url, init) => {
        const target = new URL(String(url), API)
        const method = String(init?.method || 'GET').toUpperCase()
        const path = target.pathname
        if (path.endsWith('/estimates')) return json(200, { estimates })
        if (path === '/api/dashboard/office') {
          return json(200, {
            gmail: { status: 'not_connected', address: '', attention: '' },
            schedule: { ...schedule, hours: openWeek },
          })
        }
        if (path === '/api/dashboard/calendar' && method === 'GET') return json(200, { timezone: 'America/New_York', visits, counts })
        if (path === '/api/dashboard/calendar/slots') return json(200, { slots })
        if (method === 'POST' && path.endsWith('/approve')) {
          if (approveStatus !== 200) return json(approveStatus, { error: 'Missing' })
          const id = decodeURIComponent(path.split('/').at(-2))
          visits = visits.map((visit) => (visit.estimateId === id ? { ...visit, status: 'booked', approvedAt: new Date().toISOString() } : visit))
          counts = { ...counts, requested: visits.filter((visit) => visit.status === 'requested').length }
          return json(200, { timezone: 'America/New_York', visits, counts })
        }
        if (method === 'POST' && path.endsWith('/propose')) {
          const id = decodeURIComponent(path.split('/').at(-2))
          const body = JSON.parse(init.body)
          visits = visits.map((visit) =>
            visit.estimateId === id
              ? { ...visit, status: 'proposed', proposal: { startAt: new Date(body.start).toISOString(), endAt: '', note: body.note || '', proposedAt: new Date().toISOString() } }
              : visit,
          )
          counts = {
            requested: visits.filter((visit) => visit.status === 'requested').length,
            proposed: visits.filter((visit) => visit.status === 'proposed').length,
            today: counts.today,
            thisWeek: counts.thisWeek,
          }
          return json(200, { timezone: 'America/New_York', visits, counts })
        }
        if (method === 'POST' && path.endsWith('/decline')) {
          const id = decodeURIComponent(path.split('/').at(-2))
          visits = visits.filter((visit) => visit.estimateId !== id)
          counts = { ...counts, requested: visits.filter((visit) => visit.status === 'requested').length }
          return json(200, { timezone: 'America/New_York', visits, counts })
        }
        return json(404, { error: 'Not found' })
      }),
    )
  })

  afterEach(() => {
    releaseOwnerIntake()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
    localStorage.clear()
    sessionStorage.clear()
  })

  function calls(method, pathPart) {
    return vi.mocked(fetch).mock.calls.filter(([url, init]) => {
      const used = String(init?.method || 'GET').toUpperCase()
      return used === method && String(url).includes(pathPart)
    })
  }

  it('opens the request from the deep link and keeps visitor text inert', async () => {
    render(<OwnerApp />)
    const drawer = await screen.findByTestId('visit-drawer')
    expect(drawer).toHaveTextContent('Hannah Cole')
    expect(drawer).toHaveTextContent('Water heater')
    expect(drawer).toHaveTextContent('12 Oak Street, Buffalo, NY')
    expect(drawer).toHaveTextContent('$480')
    expect(drawer).toHaveTextContent('Please use the side door')
    expect(within(drawer).getByRole('link', { name: 'hannah@example.com' })).toHaveAttribute('href', 'mailto:hannah@example.com')
    expect(within(drawer).getByRole('link', { name: '555-010-0199' })).toHaveAttribute('href', 'tel:5550100199')
    expect(screen.getByTestId('approval-alert')).toHaveTextContent('2 booking requests need your approval')
    expect(screen.getByTestId('kpi-needs-approval')).toHaveTextContent('2')
    expect(screen.getByTestId('bookings-badge')).toHaveTextContent('2')
    expect(screen.getByTestId('gmail-booking-hint')).toHaveTextContent('Connect Gmail to get these by email')
    const block = screen.getAllByTestId('cal-block').find((node) => node.textContent.includes('Hannah Cole'))
    expect(block).toHaveAttribute('data-tone', 'requested')
    expect(block).toHaveTextContent('Review')
    expect(block).toHaveTextContent('12 Oak Street')
    const hostile = screen.getAllByText(/onerror=alert/)
    expect(hostile.length).toBeGreaterThan(0)
    for (const node of hostile) expect(node.innerHTML).not.toContain('<img')
    expect(document.body.innerHTML).not.toContain('<img')
    expect(document.body.innerHTML).not.toContain('href="javascript:')
    expect(document.querySelector('a[href^="javascript:"]')).toBeNull()
    expect(document.body.textContent).not.toContain('DATA_ENCRYPTION_KEY')
    const results = await axe(screen.getByTestId('bookings-screen'))
    expect(results).toHaveNoViolations()
  })

  it('approves a request once and suggests another time', async () => {
    const user = userEvent.setup()
    render(<OwnerApp />)
    await screen.findByTestId('visit-drawer')
    await user.click(screen.getByTestId('visit-drawer-close'))
    const row = screen.getAllByTestId('approval-row').find((node) => node.textContent.includes('Hannah Cole'))
    await user.click(within(row).getByTestId('approve-visit'))
    expect(await screen.findByTestId('bookings-note')).toHaveTextContent('Approved. The customer gets the confirmation.')
    const approved = calls('POST', '/approve')
    expect(approved).toHaveLength(1)
    expect(approved[0][0]).toBe(`${API}/api/dashboard/calendar/est_hannah/approve`)
    expect(approved[0][1].credentials).toBe('include')
    expect(header(approved[0][1], 'X-Jet-CSRF')).toBe('csrf-testco')
    expect(approved[0][1].body).toBeUndefined()
    expect(screen.getByTestId('bookings-badge')).toHaveTextContent('1')
    const mia = screen.getAllByTestId('approval-row').find((node) => node.textContent.includes('onerror'))
    await user.click(within(mia).getByTestId('suggest-visit'))
    await user.selectOptions(screen.getByTestId('suggest-slot'), String(slots[0].start))
    await user.type(screen.getByTestId('suggest-note'), 'Gate is on the left')
    await user.click(screen.getByTestId('suggest-submit'))
    expect(await screen.findByTestId('bookings-note')).toHaveTextContent('Suggestion sent.')
    const proposed = calls('POST', '/propose')
    expect(proposed).toHaveLength(1)
    expect(JSON.parse(proposed[0][1].body)).toEqual({ start: slots[0].start, note: 'Gate is on the left' })
    expect(header(proposed[0][1], 'X-Jet-CSRF')).toBe('csrf-testco')
  })

  it('leaves the request in place when approve is not deployed', async () => {
    approveStatus = 404
    const user = userEvent.setup()
    render(<OwnerApp />)
    await user.click(await screen.findByTestId('drawer-approve'))
    expect(await screen.findByTestId('bookings-error')).toHaveTextContent('That action is not available yet. Nothing was changed.')
    expect(screen.getByTestId('approval-alert')).toHaveTextContent('2 booking requests')
    expect(calls('POST', '/approve')).toHaveLength(1)
  })

  it('declines from the drawer and keeps the older list', async () => {
    const user = userEvent.setup()
    render(<OwnerApp />)
    await user.click(await screen.findByTestId('drawer-decline'))
    await user.click(screen.getByTestId('visit-confirm-action'))
    expect(await screen.findByTestId('bookings-note')).toHaveTextContent('Declined.')
    expect(calls('POST', '/decline')[0][0]).toBe(`${API}/api/dashboard/calendar/est_hannah/decline`)
    await user.click(screen.getByTestId('cal-range-month'))
    expect(screen.getByTestId('cal-month')).toBeInTheDocument()
    expect(screen.queryByTestId('cal-week')).not.toBeInTheDocument()
    await user.click(screen.getByTestId('bookings-tab-list'))
    expect(await screen.findByText('Owen Booked')).toBeInTheDocument()
    expect(screen.getByTestId('mark-finished')).toBeInTheDocument()
    expect(screen.getByTestId('cancel-booking')).toBeInTheDocument()
    expect(screen.getByTestId('view-recording')).toBeInTheDocument()
  })

  it('shows the same calendar from the Calendar nav and toasts when a request arrives', async () => {
    const user = userEvent.setup()
    window.history.replaceState(null, '', '/dashboard/#/overview')
    counts = { requested: 1, today: 0, thisWeek: 0, proposed: 0 }
    render(<OwnerApp />)
    expect(await screen.findByTestId('bookings-badge')).toHaveTextContent('1')
    counts = { requested: 2, today: 0, thisWeek: 0, proposed: 0 }
    window.dispatchEvent(new Event('focus'))
    expect(await screen.findByTestId('booking-toast')).toHaveTextContent('New booking request')
    expect(screen.getByTestId('bookings-badge')).toHaveTextContent('2')
    await user.click(screen.getByTestId('nav-calendar'))
    expect(await screen.findByTestId('visit-calendar')).toBeInTheDocument()
    expect(screen.queryByText('No booked jobs yet. Approve a quote and the visit is added to this calendar.')).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Calendar' })).toBeInTheDocument()
  })
})

describe('owner office copy', () => {
  it('does not mention other product names or a receptionist number', () => {
    const sources = ['ownerOffice.js', 'OwnerOffice.jsx', 'OwnerApp.jsx', 'OwnerBookings.jsx', 'owner.css'].map((name) =>
      readFileSync(path.join(process.cwd(), 'src/owner', name), 'utf8'),
    )
    const combined = sources.join('\n')
    expect(combined).not.toContain('716-402-6088')
    expect(combined).not.toContain('7164026088')
  })
})
