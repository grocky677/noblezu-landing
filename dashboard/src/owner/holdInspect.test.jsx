import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SESSION_KEY } from '../auth'
import { releaseOwnerIntake } from '../../../src/liveIntake.ts'
import { rememberOwnerForTests } from '../../../src/ownerSession.ts'
import OwnerApp from './OwnerApp'

const API = 'https://api.calljetai.com/api/dashboard/estimates'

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
    quoteLow: 1500,
    quoteHigh: 1800,
    ownerNote: '',
    approvedAt: null,
    ...extra,
  }
}

function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

describe('Needs More Info inspection invite', () => {
  let patches

  beforeEach(() => {
    patches = []
    rememberOwnerForTests({ ownerId: 'owner-a', ownerName: 'owner-a', email: 'owner-a@example.test', csrfToken: 'csrf-owner-a' })
    localStorage.setItem(
      SESSION_KEY,
      JSON.stringify({ token: 'tok-owner-a', ownerId: 'owner-a', ownerName: 'owner-a', email: 'owner-a@example.test' }),
    )
    window.history.replaceState(null, '', '/dashboard/#/reviews')
  })

  afterEach(() => {
    releaseOwnerIntake()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  function stubFetch(rows, patchResult) {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url, init) => {
        const target = new URL(String(url))
        const method = init?.method || 'GET'
        if (method === 'PATCH') {
          const body = init?.body ? JSON.parse(String(init.body)) : {}
          patches.push({ url: String(url), body })
          return json(200, patchResult(body, decodeURIComponent(target.pathname.split('/').pop())))
        }
        return json(200, { estimates: rows })
      }),
    )
  }

  it('labels the hold button so the owner knows an inspection invite is sent', async () => {
    stubFetch([lead('lead-a', 'Pat Example')], () => ({ estimate: lead('lead-a', 'Pat Example', { status: 'hold' }) }))
    const user = userEvent.setup()
    render(<OwnerApp />)
    await user.click(await screen.findByTestId('review-watch'))
    await user.click(screen.getByRole('tab', { name: 'Estimate' }))
    const button = screen.getByTestId('hold-needs-info')
    expect(button).toHaveTextContent('Hold · Needs More Info (Sends Inspection Invite)')
    expect(button).toHaveAttribute('title', 'Holds this quote and emails the homeowner a link to book an on-site inspection.')
    expect(screen.getByTestId('hold-needs-info-hint')).toHaveTextContent(
      'Holds this quote and emails the homeowner a link to book an on-site inspection.',
    )
    expect(screen.getByTestId('quote-low')).toHaveValue('1500')
    expect(screen.getByTestId('quote-high')).toHaveValue('1800')
    expect(screen.getByTestId('estimate-range-label')).toHaveTextContent('$1,500 – $1,800')
  })

  it('holds the lead and confirms the inspection booking email', async () => {
    stubFetch([lead('lead-a', 'Pat Example')], () => ({
      estimate: lead('lead-a', 'Pat Example', {
        status: 'hold',
        notifications: [
          {
            id: 'ntf_1',
            type: 'inspection_invite',
            event: 'inspection_invite',
            at: '2026-12-21T08:00:00.000Z',
            message: 'Thank you for the live video walkthrough.',
            email: { to: 'pat@example.test', status: 'sent' },
            sms: { to: '', status: 'skipped' },
          },
        ],
      }),
      notificationResult: {
        type: 'inspection_invite',
        event: 'inspection_invite',
        message: 'Thank you for the live video walkthrough.',
        email: { to: 'pat@example.test', status: 'sent' },
        sms: { to: '', status: 'skipped' },
      },
    }))
    const user = userEvent.setup()
    render(<OwnerApp />)
    await user.click(await screen.findByTestId('review-watch'))
    await user.click(screen.getByRole('tab', { name: 'Estimate' }))
    await user.click(screen.getByTestId('hold-needs-info'))
    expect(patches).toHaveLength(1)
    expect(patches[0].body.status).toBe('hold')
    expect(await screen.findByTestId('approval-banner')).toHaveTextContent(
      'Marked Needs More Info & inspection booking email sent to pat@example.test.',
    )
  })

  it('shows a clear notice when the homeowner has no email on file', async () => {
    stubFetch([lead('lead-b', 'No Email', { email: '' })], () => ({
      estimate: lead('lead-b', 'No Email', { email: '', status: 'hold' }),
      notificationResult: {
        type: 'inspection_invite',
        event: 'inspection_invite',
        message: 'Thank you for the live video walkthrough.',
        email: { to: '', status: 'skipped' },
        sms: { to: '', status: 'skipped' },
      },
    }))
    const user = userEvent.setup()
    render(<OwnerApp />)
    await user.click(await screen.findByTestId('review-watch'))
    await user.click(screen.getByRole('tab', { name: 'Estimate' }))
    await user.click(screen.getByTestId('hold-needs-info'))
    expect(await screen.findByTestId('approval-banner')).toHaveTextContent(
      'No homeowner email is on file, so the inspection booking invite was not sent.',
    )
  })
})
