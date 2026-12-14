import { readFileSync } from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axe } from 'vitest-axe'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { rememberOwnerForTests } from '../../../src/ownerSession.ts'
import { OwnerAppointments, OwnerEmail, OwnerFollowups, OwnerHours } from './OwnerOffice'
import OwnerApp from './OwnerApp'
import { appPasswordReady, officeScheduleBody, parseBlackoutLines } from './ownerOffice'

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

describe('owner office copy', () => {
  it('does not mention other product names or a receptionist number', () => {
    const sources = ['ownerOffice.js', 'OwnerOffice.jsx', 'OwnerApp.jsx', 'owner.css'].map((name) =>
      readFileSync(path.join(process.cwd(), 'src/owner', name), 'utf8'),
    )
    const combined = sources.join('\n')
    expect(combined).not.toContain('716-402-6088')
    expect(combined).not.toContain('7164026088')
  })
})
