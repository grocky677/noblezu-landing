import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { money, quoteTotal } from '../../../src/liveIntake.ts'
import { safeMail, safeTel } from './safeLink'
import {
  addIsoDays,
  approveVisit,
  calendarSummary,
  cancelAppointment,
  dayKeyInZone,
  declineVisit,
  gridFromSchedule,
  loadCalendar,
  loadOffice,
  loadSlots,
  minutesInZone,
  proposeVisit,
  rescheduleAppointment,
  safeOfficeError,
  startOfIsoWeek,
  visitStatusLabel,
  weekdayKeyFromIso,
} from './ownerOffice'

const HOUR = 70
const UNAVAILABLE = 'That action is not available yet. Nothing was changed.'
const EMPTY_COUNTS = { requested: 0, today: 0, thisWeek: 0, proposed: 0 }

function textOf(value, max) {
  const text = typeof value === 'string' ? value.trim() : ''
  return text ? text.slice(0, max) : ''
}

function personName(visit, submission) {
  return textOf(visit?.customerName, 120) || textOf(submission?.name, 120) || 'Customer'
}

function jobOf(visit, submission) {
  return textOf(visit?.jobTitle, 140) || textOf(submission?.overview?.headline, 140) || textOf(submission?.equipment, 140)
}

function addressOf(visit, submission) {
  return textOf(visit?.address, 200) || textOf(submission?.address, 200)
}

function streetOf(address) {
  return String(address || '').split(',')[0].trim().slice(0, 80)
}

function phoneOf(visit, submission) {
  return textOf(visit?.phone, 40) || textOf(submission?.phone, 40)
}

function emailOf(visit, submission) {
  return textOf(visit?.email, 120) || textOf(submission?.email, 120)
}

function noteOf(visit, submission) {
  return textOf(visit?.customerNote, 800) || textOf(visit?.notes, 800) || textOf(submission?.note, 800)
}

function amountOf(visit, submission) {
  const raw = Number(visit?.quoteTotal)
  if (Number.isFinite(raw)) return raw
  if (Array.isArray(submission?.lines)) return quoteTotal(submission)
  return null
}

function isFinished(submission) {
  return submission?.status === 'completed' || submission?.status === 'finished'
}

function toneOf(visit, submission) {
  if (isFinished(submission)) return 'finished'
  if (visit?.status === 'requested') return 'requested'
  if (visit?.status === 'proposed') return 'proposed'
  if (visit?.status === 'cancelled') return 'cancelled'
  return 'booked'
}

function visitStart(visit) {
  const ms = Date.parse(visit?.startAt || '')
  return Number.isFinite(ms) ? ms : NaN
}

function visitDay(visit, zone) {
  const start = visitStart(visit)
  if (Number.isFinite(start)) return dayKeyInZone(start, zone)
  return /^\d{4}-\d{2}-\d{2}$/.test(String(visit?.date || '')) ? visit.date : ''
}

function formatIso(iso, options) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''))
  if (!match) return ''
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12))
  return new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', ...options }).format(date)
}

function formatClock(ms, timeZone) {
  if (!Number.isFinite(ms)) return ''
  try {
    return new Intl.DateTimeFormat('en-US', { timeZone, hour: 'numeric', minute: '2-digit' }).format(new Date(ms))
  } catch {
    return ''
  }
}

function formatStamp(value, timeZone) {
  const ms = typeof value === 'number' ? value : Date.parse(value || '')
  if (!Number.isFinite(ms)) return ''
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone,
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date(ms))
  } catch {
    return ''
  }
}

function hourLabel(minutes) {
  const hour = Math.floor(minutes / 60) % 24
  const suffix = hour >= 12 ? 'PM' : 'AM'
  const h = hour % 12 || 12
  return `${h} ${suffix}`
}

function shiftMonth(iso, delta) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''))
  if (!match) return ''
  const utc = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1 + delta, 1))
  const year = utc.getUTCFullYear()
  const month = String(utc.getUTCMonth() + 1).padStart(2, '0')
  return `${year}-${month}-01`
}

function monthCells(iso) {
  const monthKey = String(iso || '').slice(0, 7)
  const start = startOfIsoWeek(`${monthKey}-01`)
  if (!start) return []
  const cells = []
  for (let index = 0; index < 42; index += 1) {
    const day = addIsoDays(start, index)
    cells.push(day)
    if ((index + 1) % 7 === 0 && day.slice(0, 7) > monthKey) break
  }
  return cells
}

function rangeLabel(range, cursor) {
  if (range === 'month') return formatIso(`${String(cursor).slice(0, 7)}-01`, { month: 'long', year: 'numeric' })
  const start = startOfIsoWeek(cursor)
  const end = start ? addIsoDays(start, 6) : ''
  if (!start || !end) return ''
  const startText = formatIso(start, { month: 'short', day: 'numeric' })
  if (start.slice(0, 7) === end.slice(0, 7)) return `${startText} – ${Number(end.slice(8))}, ${end.slice(0, 4)}`
  const endText = formatIso(end, { month: 'short', day: 'numeric' })
  return `${startText}, ${start.slice(0, 4)} – ${endText}, ${end.slice(0, 4)}`
}

function approvalCopy(count) {
  return count === 1 ? '1 booking request needs your approval' : `${count} booking requests need your approval`
}

function placeBlocks(items) {
  const sorted = [...items].sort((a, b) => a.startMin - b.startMin || a.endMin - b.endMin)
  const columnEnds = []
  const placed = sorted.map((item) => {
    let col = columnEnds.findIndex((end) => end <= item.startMin + 0.01)
    if (col < 0) {
      col = columnEnds.length
      columnEnds.push(item.endMin)
    } else columnEnds[col] = item.endMin
    return { ...item, col }
  })
  const cols = Math.max(1, columnEnds.length)
  return placed.map((item) => ({ ...item, cols }))
}

function dayIsClosed(iso, grid, blackouts) {
  if (!grid?.ready) return false
  const key = weekdayKeyFromIso(iso)
  if (key && grid.closed[key]) return true
  return Array.isArray(blackouts) && blackouts.includes(iso)
}

function recordingOf(submission) {
  const media = submission?.media
  const nested = media && typeof media.videoUrl === 'string' ? media.videoUrl : ''
  const candidates = [submission?.videoUrl, nested, submission?.recordingUrl]
  for (const candidate of candidates) {
    if (typeof candidate === 'string' && /^https:\/\//i.test(candidate.trim())) return candidate.trim()
  }
  return ''
}

function timelineFor(visit, submission, zone) {
  const events = []
  if (visit?.requestedAt) events.push({ key: 'requested', label: 'Request received', when: formatStamp(visit.requestedAt, zone) })
  const proposal = visit?.proposal
  if (proposal && (proposal.startAt || proposal.proposedAt || proposal.note)) {
    const suggested = proposal.startAt ? formatStamp(proposal.startAt, zone) : ''
    events.push({
      key: 'proposal',
      label: suggested ? `New time suggested for ${suggested}` : 'New time suggested',
      when: formatStamp(proposal.proposedAt, zone),
      detail: textOf(proposal.note, 500),
    })
  }
  if (visit?.approvedAt) events.push({ key: 'approved', label: 'Approved', when: formatStamp(visit.approvedAt, zone) })
  else if (visit?.status === 'booked') events.push({ key: 'booked', label: 'Booked', when: '' })
  if (visit?.status === 'cancelled') events.push({ key: 'cancelled', label: 'Cancelled', when: formatStamp(visit?.decidedAt, zone) })
  const notices = Array.isArray(submission?.notifications) ? submission.notifications.slice(0, 8) : []
  notices.forEach((notice, index) => {
    const label = textOf(notice?.event, 160) || textOf(notice?.message, 160)
    if (!label) return
    events.push({ key: `notice-${index}`, label, when: formatStamp(notice?.at, zone) })
  })
  return events
}

function failureText(result) {
  if (result?.status === 404) return UNAVAILABLE
  return safeOfficeError(result?.error)
}

function SlotPicker({ slots, value, onChange, testId, label }) {
  return (
    <label className="od-field">
      <span className="od-sr">{label}</span>
      <select value={value} data-testid={testId} onChange={(event) => onChange(event.target.value)}>
        <option value="">Choose an open time</option>
        {slots.map((slot) => (
          <option key={slot.start} value={String(slot.start)}>
            {slot.label || formatStamp(slot.start, 'America/New_York')}
          </option>
        ))}
      </select>
    </label>
  )
}

function SuggestForm({ slots, slot, note, busy, onSlot, onNote, onSubmit, onClose, slotTestId, noteTestId, submitTestId }) {
  return (
    <form
      className="od-suggest"
      onSubmit={(event) => {
        event.preventDefault()
        onSubmit()
      }}
    >
      {slots.length === 0 ? <p className="od-hint">No open times in the current hours.</p> : null}
      <SlotPicker slots={slots} value={slot} onChange={onSlot} testId={slotTestId} label="Open time" />
      <label className="od-field">
        <span className="od-sr">Note to the customer</span>
        <input
          value={note}
          maxLength={500}
          placeholder="Optional note"
          autoComplete="off"
          data-testid={noteTestId}
          onChange={(event) => onNote(event.target.value)}
        />
      </label>
      <div className="od-actions">
        <button type="submit" className="od-review" data-testid={submitTestId} disabled={busy || !slot}>
          {busy ? 'Sending…' : 'Send suggestion'}
        </button>
        <button type="button" className="od-hold" onClick={onClose} disabled={busy}>
          Close
        </button>
      </div>
    </form>
  )
}

export function OwnerBookings({ mode = 'bookings', submissions = [], requestId = '', list = null, onCounts, onFinish, onViewRecording }) {
  const [visits, setVisits] = useState([])
  const [slots, setSlots] = useState([])
  const [schedule, setSchedule] = useState(null)
  const [gmail, setGmail] = useState(null)
  const [reportedZone, setReportedZone] = useState('')
  const [summary, setSummary] = useState(EMPTY_COUNTS)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')
  const [note, setNote] = useState('')
  const [calendarMissing, setCalendarMissing] = useState(false)
  const [missingRequest, setMissingRequest] = useState(false)
  const [panel, setPanel] = useState('calendar')
  const [range, setRange] = useState('week')
  const [cursor, setCursor] = useState('')
  const [openId, setOpenId] = useState('')
  const [suggestId, setSuggestId] = useState('')
  const [suggestSlot, setSuggestSlot] = useState('')
  const [suggestNote, setSuggestNote] = useState('')
  const [busyId, setBusyId] = useState('')
  const [confirm, setConfirm] = useState(null)
  const [now, setNow] = useState(() => Date.now())
  const onCountsRef = useRef(onCounts)
  const [handledRequest, setHandledRequest] = useState('')

  useEffect(() => {
    onCountsRef.current = onCounts
  }, [onCounts])

  const applyBody = useCallback((body) => {
    const timezone = typeof body?.timezone === 'string' ? body.timezone.trim() : ''
    const nextVisits = Array.isArray(body?.visits) ? body.visits.filter((visit) => visit && typeof visit.estimateId === 'string' && visit.estimateId) : []
    const nextSummary = calendarSummary({
      timezone: timezone || 'America/New_York',
      visits: nextVisits,
      counts: body?.counts,
    })
    setVisits(nextVisits)
    if (timezone) setReportedZone(timezone)
    setSummary(nextSummary)
    onCountsRef.current?.(nextSummary)
  }, [])

  useEffect(() => {
    let stopped = false
    const pull = () => {
      setNow(Date.now())
      Promise.all([loadCalendar(), loadOffice(), loadSlots()]).then(([listResult, office, open]) => {
        if (stopped) return
        setReady(true)
        if (!listResult.ok) {
          setCalendarMissing(listResult.status === 404)
          setError(listResult.status === 404 ? '' : safeOfficeError(listResult.error || 'Could not load appointments.'))
        } else {
          setCalendarMissing(false)
          setError('')
          applyBody(listResult.body)
        }
        if (office.ok && office.body?.schedule) setSchedule(office.body.schedule)
        if (office.ok) setGmail(office.body?.gmail || null)
        if (open.ok) setSlots(Array.isArray(open.body?.slots) ? open.body.slots : [])
      })
    }
    pull()
    const timer = window.setInterval(pull, 60000)
    const onFocus = () => pull()
    window.addEventListener('focus', onFocus)
    return () => {
      stopped = true
      window.clearInterval(timer)
      window.removeEventListener('focus', onFocus)
    }
  }, [applyBody])

  const zone = reportedZone || schedule?.timezone || 'America/New_York'
  const todayIso = dayKeyInZone(now, zone)
  const activeCursor = cursor || todayIso
  const activePanel = calendarMissing ? 'list' : panel
  const activeOpenId = mode === 'bookings' ? openId : ''
  if (mode === 'bookings' && ready && requestId && handledRequest !== requestId && !calendarMissing) {
    const match = visits.some((visit) => visit.estimateId === requestId)
    setHandledRequest(requestId)
    if (match) {
      setOpenId(requestId)
      setMissingRequest(false)
      if (panel !== 'calendar') setPanel('calendar')
    } else if (!missingRequest) setMissingRequest(true)
  }
  if (openId && ready && mode === 'bookings' && !visits.some((visit) => visit.estimateId === openId)) {
    setOpenId('')
  }

  const byId = useMemo(() => {
    const map = new Map()
    for (const item of submissions) {
      if (item?.id) map.set(item.id, item)
    }
    return map
  }, [submissions])

  async function commit(id, task, success) {
    if (busyId) return
    setBusyId(id)
    setError('')
    setNote('')
    const result = await task()
    if (!result?.ok) {
      setBusyId('')
      setConfirm(null)
      setError(failureText(result))
      return
    }
    if (result.body && (Array.isArray(result.body.visits) || result.body.counts)) applyBody(result.body)
    else {
      const refreshed = await loadCalendar()
      if (refreshed.ok) applyBody(refreshed.body)
    }
    const open = await loadSlots()
    if (open.ok) setSlots(Array.isArray(open.body?.slots) ? open.body.slots : [])
    setBusyId('')
    setConfirm(null)
    setSuggestId('')
    setSuggestSlot('')
    setSuggestNote('')
    setNote(success)
  }

  function openSuggest(id) {
    setSuggestId(id)
    setSuggestSlot('')
    setSuggestNote('')
    setError('')
  }

  function sendSuggestion(id, start, text) {
    if (!start) {
      setError('Choose an open time.')
      return
    }
    void commit(id, () => proposeVisit(id, Number(start), text), 'Suggestion sent. The customer can accept that time.')
  }

  const requested = visits.filter((visit) => visit.status === 'requested').sort((a, b) => (visitStart(a) || 0) - (visitStart(b) || 0))
  const openVisit = visits.find((visit) => visit.estimateId === activeOpenId) || null
  const showCalendar = mode === 'calendar' || activePanel === 'calendar'
  const gmailOff = gmail && gmail.status !== 'connected'
  const grid = gridFromSchedule(schedule)

  return (
    <section className="od-bookings" data-testid={mode === 'calendar' ? 'calendar-screen' : 'bookings-screen'}>
      {mode === 'bookings' && summary.requested > 0 ? (
        <div className="od-alert" role="status" data-testid="approval-alert">
          {approvalCopy(summary.requested)}
        </div>
      ) : null}
      {mode === 'calendar' && summary.requested > 0 ? (
        <p className="od-alert" data-testid="calendar-approval-link">
          <a href="#/bookings">{approvalCopy(summary.requested)}</a>
        </p>
      ) : null}
      {gmailOff ? (
        <p className="od-hint" data-testid="gmail-booking-hint">
          Connect Gmail to get these by email. <a href="#/settings/email">Email settings</a>
        </p>
      ) : null}
      {calendarMissing ? (
        <p className="od-hint" data-testid="calendar-unavailable">
          Booking approval is not on this server yet. Visits already booked are still in the list.
        </p>
      ) : null}
      {missingRequest ? (
        <p className="od-hint" role="status" data-testid="request-missing">
          That request is not on the calendar.
        </p>
      ) : null}
      {!ready ? (
        <p className="od-hint" data-testid="bookings-loading">
          Loading bookings…
        </p>
      ) : null}
      {ready && mode === 'bookings' ? (
        <section className="od-kpis" aria-label="Booking totals">
          {[
            ['kpi-needs-approval', 'Needs approval', summary.requested],
            ['kpi-today-visits', "Today's visits", summary.today],
            ['kpi-booked-week', 'Booked this week', summary.thisWeek],
            ['kpi-waiting-customer', 'Waiting on customer', summary.proposed],
          ].map(([id, label, value]) => (
            <article key={id} className="od-kpi" data-testid={id}>
              <p>{label}</p>
              <strong>{value}</strong>
            </article>
          ))}
        </section>
      ) : null}
      {ready && mode === 'bookings' ? (
        <div className="od-filters" role="tablist" aria-label="Bookings">
          <button
            type="button"
            role="tab"
            id="bookings-tab-calendar"
            aria-selected={activePanel === 'calendar'}
            aria-controls="bookings-panel"
            data-testid="bookings-tab-calendar"
            onClick={() => setPanel('calendar')}
          >
            Calendar
          </button>
          <button
            type="button"
            role="tab"
            id="bookings-tab-list"
            aria-selected={activePanel === 'list'}
            aria-controls="bookings-panel"
            data-testid="bookings-tab-list"
            onClick={() => setPanel('list')}
          >
            List
          </button>
        </div>
      ) : null}
      {ready && showCalendar ? (
        <div role={mode === 'bookings' ? 'tabpanel' : undefined} id="bookings-panel" aria-labelledby={mode === 'bookings' ? 'bookings-tab-calendar' : undefined}>
          {mode === 'bookings' ? (
            <section className="od-card" data-testid="approval-list">
              <header>
                <h2>Needs your approval</h2>
                <span>{requested.length === 1 ? '1 request' : `${requested.length} requests`}</span>
              </header>
              {requested.length === 0 ? (
                <p className="od-hint" data-testid="approval-empty">
                  No requests waiting on you.
                </p>
              ) : (
                <div className="od-list">
                  {requested.map((visit) => {
                    const submission = byId.get(visit.estimateId) || null
                    const name = personName(visit, submission)
                    const job = jobOf(visit, submission)
                    const street = streetOf(addressOf(visit, submission))
                    const amount = amountOf(visit, submission)
                    const suggesting = suggestId === visit.estimateId
                    return (
                      <article key={visit.estimateId} className="od-request" data-testid="approval-row">
                        <button type="button" className="od-request-main" onClick={() => setOpenId(visit.estimateId)}>
                          <span className="od-row-top">
                            <strong>{name}</strong>
                            <span className="od-status is-pending">Needs approval</span>
                          </span>
                          <span className="od-meta">{visit.timeLabel || formatStamp(visit.startAt, zone)}</span>
                          {job || street ? <span className="od-meta">{[job, street].filter(Boolean).join(' · ')}</span> : null}
                          {amount != null ? <b>{money(amount)}</b> : null}
                        </button>
                        <div className="od-request-actions">
                          <button
                            type="button"
                            className="od-approve"
                            data-testid="approve-visit"
                            disabled={Boolean(busyId)}
                            onClick={() => void commit(visit.estimateId, () => approveVisit(visit.estimateId), 'Approved. The customer gets the confirmation.')}
                          >
                            {busyId === visit.estimateId && !suggesting ? 'Approving…' : 'Approve'}
                          </button>
                          <button type="button" className="od-hold" data-testid="suggest-visit" disabled={Boolean(busyId)} onClick={() => openSuggest(visit.estimateId)}>
                            Suggest new time
                          </button>
                        </div>
                        {suggesting ? (
                          <SuggestForm
                            slots={slots}
                            slot={suggestSlot}
                            note={suggestNote}
                            busy={busyId === visit.estimateId}
                            onSlot={setSuggestSlot}
                            onNote={setSuggestNote}
                            onClose={() => setSuggestId('')}
                            onSubmit={() => sendSuggestion(visit.estimateId, suggestSlot, suggestNote)}
                            slotTestId="suggest-slot"
                            noteTestId="suggest-note"
                            submitTestId="suggest-submit"
                          />
                        ) : null}
                      </article>
                    )
                  })}
                </div>
              )}
            </section>
          ) : null}
          <VisitCalendar
            visits={visits}
            byId={byId}
            zone={zone}
            now={now}
            range={range}
            cursor={activeCursor}
            grid={grid}
            blackouts={schedule?.blackouts}
            onRange={setRange}
            onCursor={setCursor}
            onOpen={setOpenId}
          />
          <WeekLists visits={visits} byId={byId} zone={zone} todayIso={todayIso} onOpen={setOpenId} />
        </div>
      ) : null}
      {ready && mode === 'bookings' && activePanel === 'list' ? (
        <div role="tabpanel" id="bookings-panel" aria-labelledby="bookings-tab-list" data-testid="bookings-list-panel">
          {list}
        </div>
      ) : null}
      {error ? (
        <p className="od-error" role="alert" data-testid="bookings-error">
          {error}
        </p>
      ) : null}
      {note ? (
        <p className="od-hint" role="status" data-testid="bookings-note">
          {note}
        </p>
      ) : null}
      {openVisit ? (
        <VisitDrawer
          key={openVisit.estimateId}
          visit={openVisit}
          submission={byId.get(openVisit.estimateId) || null}
          zone={zone}
          slots={slots}
          busy={busyId === openVisit.estimateId}
          onClose={() => setOpenId('')}
          onApprove={() => void commit(openVisit.estimateId, () => approveVisit(openVisit.estimateId), 'Approved. The customer gets the confirmation.')}
          onPropose={(start, text) => sendSuggestion(openVisit.estimateId, start, text)}
          onDecline={() => setConfirm({ kind: 'decline', id: openVisit.estimateId })}
          onCancel={() => setConfirm({ kind: 'cancel', id: openVisit.estimateId })}
          onReschedule={(start) => void commit(openVisit.estimateId, () => rescheduleAppointment(openVisit.estimateId, Number(start)), 'Visit rescheduled.')}
          onFinish={onFinish}
          onViewRecording={onViewRecording}
        />
      ) : null}
      {confirm ? (
        <Confirm
          title={confirm.kind === 'decline' ? 'Decline request' : 'Cancel visit'}
          body={
            confirm.kind === 'decline'
              ? 'Decline this time? The hold is released and the customer gets a note to pick another.'
              : 'Cancel this visit? The customer is emailed that the time is off the schedule.'
          }
          confirmLabel={confirm.kind === 'decline' ? 'Decline' : 'Cancel visit'}
          busy={Boolean(busyId)}
          onClose={() => {
            if (!busyId) setConfirm(null)
          }}
          onConfirm={() => {
            if (confirm.kind === 'decline') {
              void commit(confirm.id, () => declineVisit(confirm.id), 'Declined. The customer can pick another time.')
            } else {
              void commit(confirm.id, () => cancelAppointment(confirm.id), 'Visit cancelled.')
            }
          }}
        />
      ) : null}
    </section>
  )
}

function VisitCalendar({ visits, byId, zone, now, range, cursor, grid, blackouts, onRange, onCursor, onOpen }) {
  const todayIso = dayKeyInZone(now, zone)
  const weekStart = startOfIsoWeek(cursor)
  const days = weekStart ? Array.from({ length: 7 }, (_, index) => addIsoDays(weekStart, index)) : []
  const hoursReady = Boolean(grid?.ready)
  const hours = []
  if (hoursReady) {
    for (let minute = grid.startMin; minute < grid.endMin; minute += 60) hours.push(minute)
  }
  const template = `52px ${days.map((iso) => (dayIsClosed(iso, grid, blackouts) ? 'minmax(32px, 0.42fr)' : 'minmax(0, 1.35fr)')).join(' ')}`
  const nowMin = minutesInZone(now, zone)
  const showNow = range === 'week' && hoursReady && days.includes(todayIso) && nowMin != null && nowMin >= grid.startMin && nowMin <= grid.endMin

  function visitsOn(iso) {
    return visits.filter((visit) => visit.status !== 'cancelled' && visitDay(visit, zone) === iso)
  }

  function go(delta) {
    if (range === 'month') onCursor(shiftMonth(cursor, delta))
    else if (weekStart) onCursor(addIsoDays(weekStart, delta * 7))
  }

  return (
    <section className={`od-card od-cal is-${range}${hoursReady ? '' : ' is-agenda-only'}`} data-testid="visit-calendar">
      <header className="od-cal-toolbar">
        <div className="od-filters" role="group" aria-label="Calendar range">
          <button type="button" aria-pressed={range === 'week'} data-testid="cal-range-week" onClick={() => onRange('week')}>
            Week
          </button>
          <button type="button" aria-pressed={range === 'month'} data-testid="cal-range-month" onClick={() => onRange('month')}>
            Month
          </button>
        </div>
        <div className="od-cal-nav">
          <button type="button" aria-label={range === 'week' ? 'Previous week' : 'Previous month'} onClick={() => go(-1)}>
            ‹
          </button>
          <strong data-testid="cal-label">{rangeLabel(range, cursor)}</strong>
          <button type="button" aria-label={range === 'week' ? 'Next week' : 'Next month'} onClick={() => go(1)}>
            ›
          </button>
          <button type="button" onClick={() => onCursor(todayIso)}>
            Today
          </button>
        </div>
      </header>
      <ul className="od-legend" aria-label="Visit colors">
        <li><span className="od-swatch is-booked" /> Approved</li>
        <li><span className="od-swatch is-requested" /> Needs approval</li>
        <li><span className="od-swatch is-proposed" /> Waiting on customer</li>
        <li><span className="od-swatch is-finished" /> Finished</li>
      </ul>
      {range === 'week' && hoursReady ? (
        <div className="od-cal-scroll">
          <div className="od-cal-head" style={{ gridTemplateColumns: template }}>
            <span />
            {days.map((iso) => {
              const closed = dayIsClosed(iso, grid, blackouts)
              const today = iso === todayIso
              return (
                <div key={iso} className={today ? 'is-today' : undefined}>
                  <span>{formatIso(iso, { weekday: 'short' })}</span>
                  <b>{Number(iso.slice(8))}</b>
                  {closed ? <small>Closed</small> : null}
                </div>
              )
            })}
          </div>
          <div className="od-cal-plane">
          <div className="od-cal-grid" data-testid="cal-week" style={{ gridTemplateColumns: template, '--hour': `${HOUR}px` }}>
            <div className="od-cal-hours" aria-hidden="true">
              {hours.map((minute) => (
                <span key={minute} style={{ height: HOUR }}>
                  {hourLabel(minute)}
                </span>
              ))}
            </div>
            {days.map((iso) => {
              const closed = dayIsClosed(iso, grid, blackouts)
              const items = visitsOn(iso)
              const placed = []
              const loose = []
              for (const visit of items) {
                const start = visitStart(visit)
                const end = Date.parse(visit.endAt || '')
                const startMin = Number.isFinite(start) ? minutesInZone(start, zone) : null
                const endMin = Number.isFinite(end) ? minutesInZone(end, zone) : startMin != null ? startMin + 60 : null
                if (startMin == null || endMin == null || endMin <= grid.startMin || startMin >= grid.endMin) {
                  loose.push(visit)
                  continue
                }
                placed.push({ visit, startMin, endMin: Math.max(endMin, startMin + 15) })
              }
              const blocks = placeBlocks(placed)
              return (
                <div key={iso} className={closed ? 'od-cal-col is-closed' : 'od-cal-col'} style={{ height: hours.length * HOUR }} aria-current={iso === todayIso ? 'date' : undefined}>
                  {loose.map((visit) => (
                    <VisitBlock key={visit.estimateId} visit={visit} submission={byId.get(visit.estimateId)} zone={zone} onOpen={onOpen} loose />
                  ))}
                  {blocks.map((block) => (
                    <VisitBlock
                      key={block.visit.estimateId}
                      visit={block.visit}
                      submission={byId.get(block.visit.estimateId)}
                      zone={zone}
                      onOpen={onOpen}
                      style={{
                        top: ((Math.max(block.startMin, grid.startMin) - grid.startMin) / 60) * HOUR,
                        height: Math.max(28, ((Math.min(block.endMin, grid.endMin) - Math.max(block.startMin, grid.startMin)) / 60) * HOUR),
                        left: `calc(3px + ${block.col} * (100% - 6px) / ${block.cols})`,
                        width: `calc((100% - 6px) / ${block.cols})`,
                      }}
                    />
                  ))}
                </div>
              )
            })}
          </div>
          {showNow ? <div className="od-now" data-testid="cal-now" style={{ top: ((nowMin - grid.startMin) / 60) * HOUR }} /> : null}
          </div>
        </div>
      ) : null}
      {range === 'week' ? (
        <ol className="od-agenda" data-testid="cal-agenda">
          {days.map((iso) => {
            const closed = dayIsClosed(iso, grid, blackouts)
            const items = visitsOn(iso)
            return (
              <li key={iso}>
                <h3>
                  {formatIso(iso, { weekday: 'long', month: 'short', day: 'numeric' })}
                  {closed ? ' · Closed' : ''}
                </h3>
                {items.length === 0 ? <p className="od-hint">No visits</p> : null}
                {items.map((visit) => {
                  const submission = byId.get(visit.estimateId) || null
                  const tone = toneOf(visit, submission)
                  return (
                    <button key={visit.estimateId} type="button" className={`od-agenda-item is-${tone}`} data-testid="agenda-visit" data-tone={tone} onClick={() => onOpen(visit.estimateId)}>
                      <span>{visit.timeLabel || formatClock(visitStart(visit), zone) || 'Time to confirm'}</span>
                      <strong>{personName(visit, submission)}</strong>
                      <span>{[jobOf(visit, submission), streetOf(addressOf(visit, submission))].filter(Boolean).join(' · ')}</span>
                    </button>
                  )
                })}
              </li>
            )
          })}
        </ol>
      ) : (
        <MonthGrid cursor={cursor} todayIso={todayIso} visits={visits} byId={byId} zone={zone} onOpen={onOpen} />
      )}
    </section>
  )
}

function VisitBlock({ visit, submission, zone, onOpen, style, loose }) {
  const tone = toneOf(visit, submission || null)
  const name = personName(visit, submission)
  const job = jobOf(visit, submission)
  const street = streetOf(addressOf(visit, submission))
  const when = formatClock(visitStart(visit), zone)
  const label = [tone === 'requested' ? 'Review' : visitStatusLabel(visit.status), when, name, job, street].filter(Boolean).join(', ')
  return (
    <button
      type="button"
      className={loose ? `od-block is-loose is-${tone}` : `od-block is-${tone}`}
      style={style}
      data-testid="cal-block"
      data-tone={tone}
      aria-label={label}
      onClick={() => onOpen(visit.estimateId)}
    >
      <span className="od-block-line">
        <span>{when || 'Time'}</span>
        {tone === 'requested' ? <span className="od-block-tag">Review</span> : null}
      </span>
      <strong>{name}</strong>
      {job ? <span>{job}</span> : null}
      {street ? <span>{street}</span> : null}
    </button>
  )
}

function MonthGrid({ cursor, todayIso, visits, byId, zone, onOpen }) {
  const monthKey = String(cursor).slice(0, 7)
  const cells = monthCells(cursor)
  const heads = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
  return (
    <div className="od-month" data-testid="cal-month">
      <div className="od-month-head">
        {heads.map((label) => (
          <span key={label}>{label}</span>
        ))}
      </div>
      <div className="od-month-grid">
        {cells.map((iso) => {
          const outside = !iso.startsWith(monthKey)
          const items = visits.filter((visit) => visit.status !== 'cancelled' && visitDay(visit, zone) === iso)
          const shown = items.slice(0, 3)
          return (
            <div key={iso} className={outside ? 'od-month-cell is-outside' : 'od-month-cell'} aria-current={iso === todayIso ? 'date' : undefined}>
              <span className={iso === todayIso ? 'is-today' : undefined}>{Number(iso.slice(8))}</span>
              {shown.map((visit) => {
                const submission = byId.get(visit.estimateId) || null
                const tone = toneOf(visit, submission)
                const name = personName(visit, submission)
                return (
                  <button key={visit.estimateId} type="button" className={`od-month-chip is-${tone}`} data-testid="month-chip" data-tone={tone} onClick={() => onOpen(visit.estimateId)}>
                    <span className={`od-month-dot is-${tone}`} aria-hidden="true" />
                    <span className="od-chip-copy">
                      {formatClock(visitStart(visit), zone)} {name}
                    </span>
                  </button>
                )
              })}
              {items.length > shown.length ? <small className="od-meta">+{items.length - shown.length}</small> : null}
            </div>
          )
        })}
      </div>
    </div>
  )
}

function WeekLists({ visits, byId, zone, todayIso, onOpen }) {
  const weekStart = startOfIsoWeek(todayIso)
  const weekEnd = weekStart ? addIsoDays(weekStart, 7) : ''
  const active = visits.filter((visit) => visit.status !== 'cancelled')
  const today = active.filter((visit) => visitDay(visit, zone) === todayIso).sort((a, b) => (visitStart(a) || 0) - (visitStart(b) || 0))
  const rest = active
    .filter((visit) => {
      const day = visitDay(visit, zone)
      return weekEnd && day > todayIso && day < weekEnd
    })
    .sort((a, b) => (visitStart(a) || 0) - (visitStart(b) || 0))
  return (
    <div className="od-split od-daylists">
      <DayGroup title="Today" testId="today-list" visits={today} byId={byId} zone={zone} empty="Nothing on today's schedule." onOpen={onOpen} />
      <DayGroup title="Rest of this week" testId="week-rest-list" visits={rest} byId={byId} zone={zone} empty="Nothing else this week." onOpen={onOpen} />
    </div>
  )
}

function DayGroup({ title, testId, visits, byId, zone, empty, onOpen }) {
  return (
    <section className="od-card" data-testid={testId}>
      <header>
        <h2>{title}</h2>
      </header>
      {visits.length === 0 ? <p className="od-hint">{empty}</p> : null}
      <div className="od-list">
        {visits.map((visit) => {
          const submission = byId.get(visit.estimateId) || null
          const tone = toneOf(visit, submission)
          return (
            <button key={visit.estimateId} type="button" className={`od-day-row is-${tone}`} data-testid="day-row" data-tone={tone} onClick={() => onOpen(visit.estimateId)}>
              <span>{visit.timeLabel || formatStamp(visit.startAt, zone)}</span>
              <strong>{personName(visit, submission)}</strong>
              <small>{[jobOf(visit, submission), streetOf(addressOf(visit, submission))].filter(Boolean).join(' · ')}</small>
            </button>
          )
        })}
      </div>
    </section>
  )
}

function useFocusTrap(active) {
  const ref = useRef(null)
  useEffect(() => {
    if (!active) return undefined
    const root = ref.current
    if (!root) return undefined
    const previous = document.activeElement
    const selector = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    const items = () => [...root.querySelectorAll(selector)]
    items()[0]?.focus()
    const onKey = (event) => {
      if (event.key !== 'Tab') return
      const nodes = items()
      if (!nodes.length) return
      const first = nodes[0]
      const last = nodes[nodes.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      if (previous && typeof previous.focus === 'function') previous.focus()
    }
  }, [active])
  return ref
}

function VisitDrawer({ visit, submission, zone, slots, busy, onClose, onApprove, onPropose, onDecline, onCancel, onReschedule, onFinish, onViewRecording }) {
  const trapRef = useFocusTrap(true)
  const [suggesting, setSuggesting] = useState(false)
  const [slot, setSlot] = useState('')
  const [text, setText] = useState('')
  const [nextSlot, setNextSlot] = useState('')
  const tone = toneOf(visit, submission)
  const name = personName(visit, submission)
  const phone = phoneOf(visit, submission)
  const email = emailOf(visit, submission)
  const tel = safeTel(phone)
  const mail = safeMail(email)
  const address = addressOf(visit, submission)
  const job = jobOf(visit, submission)
  const amount = amountOf(visit, submission)
  const customerNote = noteOf(visit, submission)
  const events = timelineFor(visit, submission, zone)
  const canApprove = visit.status === 'requested' && tone !== 'finished'
  const canSuggest = (visit.status === 'requested' || visit.status === 'proposed') && tone !== 'finished'
  const canDecline = visit.status === 'requested' || visit.status === 'proposed'
  const canReschedule = visit.status === 'booked' && tone !== 'finished'
  const canCancel = visit.status === 'requested' || visit.status === 'proposed' || visit.status === 'booked'
  const recording = recordingOf(submission)

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <>
      <button type="button" className="od-scrim" aria-label="Close visit" onClick={onClose} />
      <div ref={trapRef} className="od-drawer" role="dialog" aria-modal="true" aria-labelledby="visit-title" data-testid="visit-drawer">
        <div className="od-drawer-head">
          <div>
            <p className="od-kicker">Visit</p>
            <h2 id="visit-title">{name}</h2>
            <span className={`od-status is-${tone === 'requested' ? 'pending' : tone === 'proposed' ? 'hold' : tone === 'booked' ? 'booked' : tone === 'finished' ? 'finished' : 'neutral'}`}>
              {tone === 'finished' ? 'Finished' : visitStatusLabel(visit.status)}
            </span>
          </div>
          <button type="button" className="od-close" data-testid="visit-drawer-close" onClick={onClose}>
            Close
          </button>
        </div>
        <div className="od-drawer-body">
          <p className="od-visit-when" data-testid="drawer-when">
            {visit.timeLabel || formatStamp(visit.startAt, zone) || 'Time not set'}
          </p>
          {visit.status === 'proposed' && visit.proposal?.startAt ? (
            <p className="od-hint" data-testid="drawer-proposal">
              Suggested {formatStamp(visit.proposal.startAt, zone)}
            </p>
          ) : null}
          {textOf(visit.proposal?.note, 500) ? <p className="od-hint">{textOf(visit.proposal.note, 500)}</p> : null}
          <dl className="od-facts">
            {job ? (
              <>
                <dt>Job</dt>
                <dd>{job}</dd>
              </>
            ) : null}
            {address ? (
              <>
                <dt>Address</dt>
                <dd>{address}</dd>
              </>
            ) : null}
            {phone ? (
              <>
                <dt>Phone</dt>
                <dd>{tel ? <a href={tel}>{phone}</a> : phone}</dd>
              </>
            ) : null}
            {email ? (
              <>
                <dt>Email</dt>
                <dd>{mail ? <a href={mail}>{email}</a> : email}</dd>
              </>
            ) : null}
            {amount != null ? (
              <>
                <dt>Quote</dt>
                <dd>{money(amount)}</dd>
              </>
            ) : null}
          </dl>
          {customerNote ? (
            <blockquote className="od-customer-note" data-testid="customer-note">
              {customerNote}
            </blockquote>
          ) : null}
          {events.length ? (
            <ol className="od-timeline" data-testid="visit-timeline">
              {events.map((event) => (
                <li key={event.key}>
                  <strong>{event.label}</strong>
                  {event.when ? <span>{event.when}</span> : null}
                  {event.detail ? <p>{event.detail}</p> : null}
                </li>
              ))}
            </ol>
          ) : null}
          <div className="od-actions od-visit-actions">
            {canApprove ? (
              <button type="button" className="od-approve" data-testid="drawer-approve" disabled={busy} onClick={onApprove}>
                {busy ? 'Working…' : 'Approve & send confirmation'}
              </button>
            ) : null}
            {canSuggest ? (
              <button type="button" className="od-hold" data-testid="drawer-suggest" disabled={busy} onClick={() => setSuggesting((open) => !open)}>
                Suggest another time
              </button>
            ) : null}
            {canDecline ? (
              <button type="button" className="od-delete" data-testid="drawer-decline" disabled={busy} onClick={onDecline}>
                Decline
              </button>
            ) : null}
            {canCancel ? (
              <button type="button" className="od-delete" data-testid="drawer-cancel" disabled={busy} onClick={onCancel}>
                Cancel visit
              </button>
            ) : null}
            {submission && !isFinished(submission) && onFinish ? (
              <button type="button" className="od-finish" data-testid="drawer-finish" disabled={busy} onClick={() => onFinish(submission)}>
                Mark as Finished
              </button>
            ) : null}
            {recording && onViewRecording ? (
              <button type="button" className="od-review" data-testid="drawer-recording" onClick={() => onViewRecording(submission)}>
                View recording
              </button>
            ) : null}
          </div>
          {suggesting ? (
            <SuggestForm
              slots={slots}
              slot={slot}
              note={text}
              busy={busy}
              onSlot={setSlot}
              onNote={setText}
              onClose={() => setSuggesting(false)}
              onSubmit={() => onPropose(slot, text)}
              slotTestId="drawer-slot"
              noteTestId="drawer-note"
              submitTestId="drawer-suggest-submit"
            />
          ) : null}
          {canReschedule ? (
            <form
              className="od-suggest"
              onSubmit={(event) => {
                event.preventDefault()
                if (nextSlot) onReschedule(nextSlot)
              }}
            >
              <SlotPicker slots={slots} value={nextSlot} onChange={setNextSlot} testId="drawer-reschedule-slot" label={`New time for ${name}`} />
              <button type="submit" className="od-review" data-testid="drawer-reschedule" disabled={busy || !nextSlot}>
                Reschedule
              </button>
            </form>
          ) : null}
        </div>
      </div>
    </>
  )
}

function Confirm({ title, body, confirmLabel, busy, onConfirm, onClose }) {
  const trapRef = useFocusTrap(true)
  useEffect(() => {
    const onKey = (event) => {
      if (event.key !== 'Escape' || busy) return
      event.preventDefault()
      event.stopPropagation()
      onClose()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [busy, onClose])
  return (
    <div className="od-confirm" role="presentation" onClick={() => { if (!busy) onClose() }}>
      <div
        ref={trapRef}
        className="od-confirm-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="visit-confirm-title"
        data-testid="visit-confirm"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id="visit-confirm-title">{title}</h2>
        <p>{body}</p>
        <div className="od-confirm-actions">
          <button type="button" className="od-hold" onClick={onClose} disabled={busy}>
            Keep
          </button>
          <button type="button" className="od-delete" data-testid="visit-confirm-action" onClick={onConfirm} disabled={busy}>
            {busy ? 'Working…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
