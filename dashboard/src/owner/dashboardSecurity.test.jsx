import { render, screen, within } from '@testing-library/react'
import { axe } from 'vitest-axe'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SESSION_KEY } from '../auth'
import { bindOwnerIntake, deleteSubmission, releaseOwnerIntake } from '../../../src/liveIntake.ts'
import { rememberOwnerForTests } from '../../../src/ownerSession.ts'
import OwnerApp from './OwnerApp'

const API = 'https://visual-intake-demo.onrender.com/api/dashboard/estimates'

function lead(id, name, extra = {}) {
  return {
    id,
    createdAt: '2026-12-01T15:04:00.000Z',
    status: 'pending_approval',
    trade: 'HVAC',
    customerName: name,
    phone: '5555550100',
    email: 'pat@example.test',
    address: '1 Example Street',
    equipment: 'Furnace',
    issueTitle: 'No heat',
    issueSummary: 'The furnace will not ignite.',
    lineItems: [{ id: `${id}-line`, label: 'Labor', description: 'Visit', price: 120 }],
    total: 120,
    ownerNote: '',
    approvedAt: null,
    ...extra,
  }
}

let currentOwner = 'owner-a'
function sessionFor(ownerId) {
  currentOwner = ownerId
  rememberOwnerForTests({ ownerId, ownerName: ownerId, email: ownerId + '@example.test', csrfToken: 'csrf-' + ownerId })
  localStorage.setItem(
    SESSION_KEY,
    JSON.stringify({ token: `tok-${ownerId}`, ownerId, ownerName: ownerId, email: `${ownerId}@example.test` }),
  )
}

function json(status, body, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  })
}

describe('OwnerApp delete, recover, and export', () => {
  let deletedIds
  let recoverStatus
  let owners

  beforeEach(() => {
    deletedIds = new Set()
    recoverStatus = 200
    owners = {
      'owner-a': [lead('lead-a', 'Pat Example')],
      'owner-b': [lead('lead-b', 'Bea Example')],
    }
    window.history.replaceState(null, '', '/dashboard/#/recordings')
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url, init) => {
        const target = new URL(String(url))
        const method = init?.method || 'GET'
        const csrf = new Headers(init?.headers).get('X-Jet-CSRF') || ''
        const ownerId = init?.credentials === 'include' ? (csrf ? csrf.replace('csrf-', '') : currentOwner) : ''
        const mine = owners[ownerId] || []
        if (target.pathname.endsWith('/recover')) {
          const id = decodeURIComponent(target.pathname.split('/').at(-2))
          if (recoverStatus !== 200) return json(recoverStatus, { ok: false })
          deletedIds.delete(id)
          const item = mine.find((entry) => entry.id === id) || lead(id, 'Pat Example')
          return json(200, { estimate: { ...item, deletedAt: null, archivedAt: null, restoredAt: '2026-12-14T01:00:00.000Z' } })
        }
        if (target.pathname.endsWith('/export')) {
          const format = target.searchParams.get('format') || 'json'
          return new Response(format === 'csv' ? 'id,createdAt\n' : '{"leads":[]}', {
            status: 200,
            headers: {
              'Content-Type': format === 'csv' ? 'text/csv' : 'application/json',
              'Content-Disposition': `attachment; filename="jet-leads-${ownerId}-2026-12-14.${format}"`,
            },
          })
        }
        if (method === 'DELETE' && target.pathname !== '/api/dashboard/estimates') {
          const id = decodeURIComponent(target.pathname.split('/').pop())
          deletedIds.add(id)
          return json(200, { ok: true, id, deletedAt: '2026-12-14T00:00:00.000Z' })
        }
        const view = target.searchParams.get('view')
        const rows = mine.map((item) => ({
          ...item,
          ...(deletedIds.has(item.id) ? { deletedAt: '2026-12-14T00:00:00.000Z' } : {}),
        }))
        const visible =
          view === 'deleted'
            ? rows.filter((item) => item.deletedAt || item.archivedAt)
            : rows.filter((item) => !item.deletedAt && !item.archivedAt)
        return json(200, { estimates: visible })
      }),
    )
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:export')
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
  })

  afterEach(() => {
    releaseOwnerIntake()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('moves a lead to Deleted with a soft DELETE and recovers it', async () => {
    sessionFor('owner-a')
    const user = userEvent.setup()
    render(<OwnerApp />)
    expect(await screen.findByText('Pat Example')).toBeInTheDocument()
    await user.click(screen.getByTestId('delete-lead'))
    await user.click(screen.getByTestId('confirm-action'))
    const deletedTab = await screen.findByTestId('leads-tab-deleted')
    expect(deletedTab).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByTestId('deleted-lead')).toHaveTextContent('Pat Example')
    await user.click(screen.getByTestId('leads-tab-active'))
    expect(within(screen.getByTestId('leads-panel')).queryByText('Pat Example')).not.toBeInTheDocument()

    const deletes = vi.mocked(fetch).mock.calls.filter(([, init]) => (init?.method || 'GET') === 'DELETE')
    expect(deletes.length).toBeGreaterThan(0)
    expect(String(deletes[0][0])).toBe(`${API}/lead-a`)
    expect(String(deletes[0][0])).not.toContain('ownerId')
    expect(deletes.some(([, init]) => String(init?.body || '').includes('erase'))).toBe(false)

    await user.click(screen.getByTestId('leads-tab-deleted'))
    await user.click(screen.getByTestId('recover-lead'))
    expect(await screen.findByTestId('live-status')).toHaveTextContent('Pat Example is back in Active.')
    expect(screen.getByTestId('leads-tab-active')).toHaveAttribute('aria-selected', 'true')
    const recovers = vi.mocked(fetch).mock.calls.filter(([url]) => String(url).includes('/recover'))
    expect(recovers.length).toBe(1)
    expect(recovers[0][1].method).toBe('POST')
    expect(recovers[0][1].credentials).toBe('include')
    expect(new Headers(recovers[0][1].headers).get('X-Jet-CSRF')).toBe('csrf-owner-a')
    expect(String(recovers[0][0])).not.toContain('ownerId')
  })

  it('keeps the deleted list when recover returns 404', async () => {
    sessionFor('owner-a')
    deletedIds.add('lead-a')
    recoverStatus = 404
    const user = userEvent.setup()
    window.history.replaceState(null, '', '/dashboard/#/reviews')
    render(<OwnerApp />)
    await user.click(await screen.findByTestId('leads-tab-deleted'))
    expect(screen.getByTestId('deleted-lead')).toHaveTextContent('Pat Example')
    await user.click(screen.getByTestId('recover-lead'))
    expect(await screen.findByTestId('deleted-error')).toHaveTextContent('That lead is not in Deleted.')
    expect(screen.getByTestId('deleted-lead')).toHaveTextContent('Pat Example')
  })

  it('labels archived leads', async () => {
    owners['owner-a'] = [lead('lead-old', 'Old Example', { archivedAt: '2024-01-01T00:00:00.000Z', archiveReason: 'retention' })]
    sessionFor('owner-a')
    const user = userEvent.setup()
    window.history.replaceState(null, '', '/dashboard/#/reviews')
    render(<OwnerApp />)
    await user.click(await screen.findByTestId('leads-tab-deleted'))
    expect(screen.getByTestId('archived-label')).toHaveTextContent('Archived, older than 2 years')
    expect(screen.getByTestId('recover-lead')).toBeInTheDocument()
    const results = await axe(document.body)
    expect(results).toHaveNoViolations()
  })

  it('downloads CSV and JSON for the signed-in owner only', async () => {
    sessionFor('owner-a')
    const user = userEvent.setup()
    const downloads = []
    HTMLAnchorElement.prototype.click.mockImplementation(function onClick() {
      downloads.push(this.download)
    })
    window.history.replaceState(null, '', '/dashboard/#/settings')
    render(<OwnerApp />)
    await screen.findByTestId('settings-export')
    expect(screen.queryByTestId('homeowner-quote-link')).toHaveAttribute('href', '/quote')
    await user.click(screen.getByTestId('export-csv'))
    await screen.findByText(/Downloaded jet-leads-owner-a-2026-12-14.csv/)
    const csvCall = vi.mocked(fetch).mock.calls.find(([url]) => String(url).includes('/export') && String(url).includes('format=csv'))
    const csvUrl = new URL(String(csvCall[0]))
    expect(csvUrl.searchParams.get('format')).toBe('csv')
    expect(csvUrl.searchParams.get('include')).toBe('leads,recordings')
    expect(csvUrl.searchParams.get('deleted')).toBe('0')
    expect(csvUrl.searchParams.has('ownerId')).toBe(false)
    expect(csvCall[1].credentials).toBe('include')
    expect(downloads.at(-1)).toBe('jet-leads-owner-a-2026-12-14.csv')

    await user.click(screen.getByTestId('export-deleted'))
    await user.click(screen.getByTestId('export-json'))
    await screen.findByText(/Downloaded jet-leads-owner-a-2026-12-14.json/)
    const jsonCall = vi.mocked(fetch).mock.calls.find(([url]) => String(url).includes('format=json'))
    const jsonUrl = new URL(String(jsonCall[0]))
    expect(jsonUrl.searchParams.get('deleted')).toBe('1')
    expect(jsonUrl.searchParams.get('include')).toBe('leads,recordings')
    expect(jsonUrl.searchParams.has('ownerId')).toBe(false)
    expect(downloads.at(-1)).toBe('jet-leads-owner-a-2026-12-14.json')
  })

  it('renders visitor-controlled strings as inert text', async () => {
    owners['owner-a'] = [
      lead('lead-x', '<img src=x onerror=alert(1)><script>alert(1)</script>', {
        phone: 'javascript:alert(1)',
        email: 'javascript:alert(1)',
      }),
    ]
    sessionFor('owner-a')
    window.history.replaceState(null, '', '/dashboard/#/reviews')
    render(<OwnerApp />)
    const row = await screen.findByText(/onerror=alert/)
    expect(row.innerHTML).not.toContain('<img')
    expect(row.innerHTML).not.toContain('<script')
    expect(document.body.innerHTML).not.toContain('href="javascript:')
    expect(document.querySelector('a[href^="javascript:"]')).toBeNull()
  })

  it('clears the previous owner after sign out', async () => {
    sessionFor('owner-a')
    const user = userEvent.setup()
    window.history.replaceState(null, '', '/dashboard/#/settings')
    const { unmount } = render(<OwnerApp />)
    expect(await screen.findByTestId('settings-export')).toBeInTheDocument()
    await user.click(screen.getByTestId('export-deleted'))
    expect(screen.getByTestId('export-deleted')).toBeChecked()
    await user.click(screen.getByTestId('sign-out'))
    expect(screen.queryByText('Pat Example')).not.toBeInTheDocument()
    expect(screen.getByTestId('export-deleted')).not.toBeChecked()
    expect(localStorage.getItem(SESSION_KEY)).toBeNull()
    unmount()

    sessionFor('owner-b')
    window.history.replaceState(null, '', '/dashboard/#/settings')
    render(<OwnerApp />)
    expect(await screen.findByTestId('settings-export')).toBeInTheDocument()
    expect(screen.queryByText('Pat Example')).not.toBeInTheDocument()
    expect(within(screen.getByTestId('export-menu')).getByTestId('export-deleted')).not.toBeChecked()
  })
})

describe('booking approval text', () => {
  beforeEach(() => {
    sessionFor('owner-a')
    window.history.replaceState(null, '', '/dashboard/#/bookings')
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url) => {
        const path = new URL(String(url)).pathname
        if (path === '/api/dashboard/calendar') {
          return json(200, {
            timezone: 'America/New_York',
            counts: { requested: 1, today: 0, thisWeek: 0, proposed: 0 },
            visits: [
              {
                estimateId: 'est_xss',
                customerName: '<img src=x onerror=alert(1)><script>alert(1)</script>',
                email: 'javascript:alert(1)',
                phone: 'javascript:alert(1)',
                status: 'requested',
                startAt: '2026-12-17T20:00:00.000Z',
                endAt: '2026-12-17T21:00:00.000Z',
                timeLabel: 'Thu 3:00 PM',
                jobTitle: 'Drain',
                address: '9 Elm Street',
              },
            ],
          })
        }
        if (path === '/api/dashboard/office') {
          return json(200, {
            gmail: { status: 'connected', address: 'owner@example.com', attention: '' },
            schedule: {
              timezone: 'America/New_York',
              slotMinutes: 60,
              bufferMinutes: 0,
              horizonDays: 30,
              hours: {
                sun: null,
                mon: { open: '09:00', close: '17:00' },
                tue: { open: '09:00', close: '17:00' },
                wed: { open: '09:00', close: '17:00' },
                thu: { open: '09:00', close: '17:00' },
                fri: { open: '09:00', close: '17:00' },
                sat: null,
              },
              blackouts: [],
              quoteFollowups: true,
              appointmentReminders: true,
            },
          })
        }
        if (path.endsWith('/slots')) return json(200, { slots: [] })
        return json(200, { estimates: [] })
      }),
    )
  })

  afterEach(() => {
    releaseOwnerIntake()
    vi.unstubAllGlobals()
  })

  it('renders a visit name as text and refuses unsafe phone and email links', async () => {
    render(<OwnerApp />)
    const rows = await screen.findAllByText(/onerror=alert/)
    expect(rows.length).toBeGreaterThan(0)
    for (const row of rows) {
      expect(row.innerHTML).not.toContain('<img')
      expect(row.innerHTML).not.toContain('<script')
    }
    expect(document.body.innerHTML).not.toContain('href="javascript:')
    expect(document.querySelector('a[href^="javascript:"]')).toBeNull()
    expect(screen.queryByTestId('gmail-booking-hint')).not.toBeInTheDocument()
  })
})

describe('offline delete', () => {
  it('marks deletedAt locally and keeps the lead', async () => {
    localStorage.clear()
    releaseOwnerIntake()
    bindOwnerIntake({ token: 'tok-owner-a', ownerId: 'owner-a', email: 'owner-a@example.test' })
    const submission = {
      id: 'local-1',
      createdAt: '2026-12-01T15:04:00.000Z',
      status: 'pending',
      trade: 'HVAC',
      name: 'Local Example',
      phone: '5555550100',
      email: 'local@example.test',
      address: '1 Example Street',
      equipment: 'Furnace',
      issue: 'The furnace will not ignite.',
      scope: [],
      lines: [{ id: 'line', label: 'Labor', detail: '', price: 10 }],
      note: '',
      laborRate: 145,
      media: { kind: 'none' },
    }
    localStorage.setItem('jet_live_submissions_v1:owner-a', JSON.stringify([submission]))
    bindOwnerIntake({ token: 'tok-owner-a', ownerId: 'owner-a', email: 'owner-a@example.test' })
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new Error('offline')
      }),
    )
    const ok = await deleteSubmission('local-1', submission)
    expect(ok).toBe(true)
    const stored = JSON.parse(localStorage.getItem('jet_live_submissions_v1:owner-a'))
    expect(stored).toHaveLength(1)
    expect(stored[0].id).toBe('local-1')
    expect(stored[0].deletedAt).toEqual(expect.any(String))
    releaseOwnerIntake()
  })
})
