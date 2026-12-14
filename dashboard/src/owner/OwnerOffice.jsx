import { useEffect, useState } from 'react'
import { safeMail } from './safeLink'
import {
  WEEKDAYS,
  appPasswordReady,
  cancelAppointment,
  connectGmail,
  disconnectGmail,
  gmailStatusClass,
  gmailStatusLabel,
  isUpcomingVisit,
  loadCalendar,
  loadOffice,
  loadSlots,
  officeScheduleBody,
  parseBlackoutLines,
  rescheduleAppointment,
  safeOfficeError,
  saveOffice,
  visitStatusLabel,
  visitWhen,
} from './ownerOffice'

const APP_PASSWORDS = 'https://myaccount.google.com/apppasswords'

function useOfficeLoad() {
  const [gmail, setGmail] = useState(null)
  const [schedule, setSchedule] = useState(null)
  const [error, setError] = useState('')
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let stopped = false
    loadOffice().then((result) => {
      if (stopped) return
      setReady(true)
      if (!result.ok || !result.body?.gmail || !result.body?.schedule) {
        setError(safeOfficeError(result.error || 'Could not load settings.'))
        return
      }
      setGmail(result.body.gmail)
      setSchedule(result.body.schedule)
      setError('')
    })
    return () => {
      stopped = true
    }
  }, [])

  return { gmail, setGmail, schedule, setSchedule, error, setError, ready }
}

export function OwnerEmail() {
  const { gmail, setGmail, error, setError, ready } = useOfficeLoad()
  const [addressDraft, setAddressDraft] = useState(null)
  const [appPassword, setAppPassword] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState('')
  const [confirm, setConfirm] = useState(false)
  const address = addressDraft === null ? gmail?.address || '' : addressDraft
  const filled = address.trim().length > 3 && appPasswordReady(appPassword)
  const connected = gmail && gmail.status !== 'not_connected'

  async function submit(kind) {
    if (busy || !filled) return
    const secret = appPassword
    setBusy(kind)
    setError('')
    setNote('')
    const result = await connectGmail(address.trim(), secret)
    setAppPassword('')
    setBusy('')
    if (!result.ok || !result.body?.gmail) {
      setError(safeOfficeError(result.error, secret))
      return
    }
    setGmail(result.body.gmail)
    if (result.body.gmail.address) setAddressDraft(result.body.gmail.address)
    setNote(kind === 'test' ? 'Test email sent to your Gmail.' : 'Test email sent. Gmail is connected.')
  }

  async function disconnect() {
    if (busy) return
    setBusy('disconnect')
    setError('')
    setNote('')
    setAppPassword('')
    const result = await disconnectGmail()
    setBusy('')
    setConfirm(false)
    if (!result.ok || !result.body?.gmail) {
      setError(safeOfficeError(result.error))
      return
    }
    setGmail(result.body.gmail)
    setAddressDraft('')
    setNote('Gmail disconnected. Customer email sends from Jet until you connect again.')
  }

  return (
    <section data-testid="gmail-card">
      <header>
        <h2>Connect your Gmail</h2>
      </header>
      <p className={`od-status ${gmailStatusClass(gmail)}`} data-testid="gmail-status">
        {ready ? gmailStatusLabel(gmail) : 'Checking Gmail…'}
      </p>
      {gmail?.status === 'needs_attention' && gmail.address ? (
        <p className="od-hint" data-testid="gmail-address-line">
          Connected as {gmail.address}
        </p>
      ) : null}
      {gmail?.attention ? (
        <p className="od-error" role="alert" data-testid="gmail-attention">
          {gmail.attention}
        </p>
      ) : null}
      <div className="od-howto" data-testid="gmail-howto">
        <p>Google only shows an app password after 2-Step Verification is on.</p>
        <ol>
          <li>Turn on 2-Step Verification for the Google account you want customers to see.</li>
          <li>
            Open{' '}
            <a href={APP_PASSWORDS} target="_blank" rel="noreferrer">
              App passwords
            </a>{' '}
            and create one for Mail.
          </li>
          <li>Paste the 16-character password below. Spaces are fine.</li>
        </ol>
      </div>
      <p className="od-hint" data-testid="gmail-fallback">
        Until Gmail is connected, customer email is sent from Jet. Replies still go to you.
      </p>
      <form
        className="od-office"
        onSubmit={(event) => {
          event.preventDefault()
          void submit('connect')
        }}
      >
        <label className="od-field">
          <span>Gmail address</span>
          <input
            type="email"
            name="gmail-address"
            autoComplete="email"
            inputMode="email"
            autoCapitalize="none"
            spellCheck={false}
            value={address}
            data-testid="gmail-address"
            onChange={(event) => setAddressDraft(event.target.value)}
            required
          />
        </label>
        <label className="od-field">
          <span>Google app password</span>
          <input
            type="password"
            name="gmail-app-password"
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            inputMode="text"
            maxLength={32}
            value={appPassword}
            data-testid="gmail-app-password"
            aria-describedby="gmail-password-hint"
            onChange={(event) => setAppPassword(event.target.value)}
            required
          />
        </label>
        <p id="gmail-password-hint" className="od-hint">
          Jet sends this once to check Gmail, then stores it on the server only if the test email succeeds. This browser does not keep it.
        </p>
        <div className="od-actions">
          <button type="submit" className="od-review" data-testid="gmail-connect" disabled={!ready || Boolean(busy) || !filled}>
            {busy === 'connect' ? 'Connecting…' : 'Connect'}
          </button>
          <button
            type="button"
            className="od-hold"
            data-testid="gmail-test"
            disabled={!ready || Boolean(busy) || !filled}
            onClick={() => void submit('test')}
          >
            {busy === 'test' ? 'Sending…' : 'Send test'}
          </button>
          {connected ? (
            <button type="button" className="od-delete" data-testid="gmail-disconnect" disabled={Boolean(busy)} onClick={() => setConfirm(true)}>
              Disconnect
            </button>
          ) : null}
        </div>
      </form>
      {error ? (
        <p className="od-error" role="alert" data-testid="gmail-error">
          {error}
        </p>
      ) : null}
      {note ? (
        <p className="od-hint" role="status" data-testid="gmail-note">
          {note}
        </p>
      ) : null}
      {confirm ? (
        <div className="od-confirm" role="presentation" onClick={() => { if (!busy) setConfirm(false) }}>
          <div
            className="od-confirm-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="gmail-disconnect-title"
            data-testid="gmail-disconnect-dialog"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="gmail-disconnect-title">Disconnect Gmail</h2>
            <p>Customer email will send from Jet until you connect again. Replies still go to you.</p>
            <div className="od-confirm-actions">
              <button type="button" className="od-hold" disabled={Boolean(busy)} onClick={() => setConfirm(false)}>
                Keep
              </button>
              <button type="button" className="od-delete" data-testid="gmail-disconnect-confirm" disabled={Boolean(busy)} onClick={() => void disconnect()}>
                {busy === 'disconnect' ? 'Disconnecting…' : 'Disconnect'}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  )
}

function hoursError(schedule) {
  if (!schedule?.timezone?.trim()) return 'Enter a timezone such as America/New_York.'
  for (const [key, label] of WEEKDAYS) {
    const day = schedule.hours?.[key]
    if (!day) continue
    if (!day.open || !day.close || day.open >= day.close) return `${label} needs an opening time before the closing time.`
  }
  const slot = Number(schedule.slotMinutes)
  const buffer = Number(schedule.bufferMinutes)
  const horizon = Number(schedule.horizonDays)
  if (!Number.isInteger(slot) || slot < 15 || slot > 240) return 'Appointment length must be between 15 and 240 minutes.'
  if (!Number.isInteger(buffer) || buffer < 0 || buffer > 180) return 'Buffer must be between 0 and 180 minutes.'
  if (!Number.isInteger(horizon) || horizon < 1 || horizon > 90) return 'Customers can book from 1 to 90 days ahead.'
  return ''
}

export function OwnerHours() {
  const { schedule, setSchedule, error, setError, ready } = useOfficeLoad()
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [blackoutDraft, setBlackoutDraft] = useState(null)
  const blackoutText = blackoutDraft === null ? (Array.isArray(schedule?.blackouts) ? schedule.blackouts.join('\n') : '') : blackoutDraft

  function patch(next) {
    setSchedule(next)
    setNote('')
  }

  async function save(event) {
    event.preventDefault()
    if (!schedule || busy) return
    const blackouts = parseBlackoutLines(blackoutText)
    const problem = hoursError(schedule) || (blackouts.ok ? '' : blackouts.error)
    if (problem) {
      setError(problem)
      return
    }
    setBusy(true)
    setError('')
    setNote('')
    const result = await saveOffice(officeScheduleBody(schedule, blackouts.blackouts))
    setBusy(false)
    if (!result.ok || !result.body?.schedule) {
      setError(safeOfficeError(result.error))
      return
    }
    setSchedule(result.body.schedule)
    setBlackoutDraft(Array.isArray(result.body.schedule.blackouts) ? result.body.schedule.blackouts.join('\n') : '')
    setNote('Hours saved.')
  }

  return (
    <section data-testid="hours-card">
      <header>
        <h2>Hours</h2>
      </header>
      <p className="od-hint">Customers book an exact time inside these hours. Closed days offer no appointments.</p>
      {schedule ? (
        <label className="od-check" data-testid="hours-approval">
          <input
            type="checkbox"
            checked={schedule.requireBookingApproval !== false}
            onChange={(event) => patch({ ...schedule, requireBookingApproval: event.target.checked })}
          />
          <span>Require approval for bookings. A customer holds the time until you approve it. Turn this off to confirm the visit as soon as they pick a time.</span>
        </label>
      ) : null}
      {!ready ? <p className="od-hint">Loading hours…</p> : null}
      {schedule ? (
        <form className="od-office" data-testid="hours-form" onSubmit={(event) => void save(event)}>
          <div className="od-hours">
            {WEEKDAYS.map(([key, label]) => {
              const day = schedule.hours?.[key] ?? null
              return (
                <div key={key} className="od-hours-day" data-testid={`hours-day-${key}`}>
                  <span>{label}</span>
                  <label>
                    <input
                      type="checkbox"
                      checked={Boolean(day)}
                      onChange={(event) => {
                        const hours = {
                          ...schedule.hours,
                          [key]: event.target.checked ? { open: '08:00', close: '17:00' } : null,
                        }
                        patch({ ...schedule, hours })
                      }}
                    />
                    Open
                  </label>
                  {day ? (
                    <span className="od-hours-times">
                      <input
                        type="time"
                        value={day.open}
                        aria-label={`${label} opens`}
                        onChange={(event) => {
                          const hours = { ...schedule.hours, [key]: { ...day, open: event.target.value } }
                          patch({ ...schedule, hours })
                        }}
                      />
                      <span aria-hidden="true">to</span>
                      <input
                        type="time"
                        value={day.close}
                        aria-label={`${label} closes`}
                        onChange={(event) => {
                          const hours = { ...schedule.hours, [key]: { ...day, close: event.target.value } }
                          patch({ ...schedule, hours })
                        }}
                      />
                    </span>
                  ) : (
                    <span className="od-hint">Closed</span>
                  )}
                </div>
              )
            })}
          </div>
          <div className="od-fields">
            <label className="od-field">
              <span>Appointment length (minutes)</span>
              <input
                type="number"
                inputMode="numeric"
                min={15}
                max={240}
                step={1}
                value={schedule.slotMinutes}
                data-testid="hours-slot"
                onChange={(event) => patch({ ...schedule, slotMinutes: event.target.value === '' ? '' : Number(event.target.value) })}
              />
            </label>
            <label className="od-field">
              <span>Buffer between visits (minutes)</span>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                max={180}
                step={1}
                value={schedule.bufferMinutes}
                data-testid="hours-buffer"
                onChange={(event) => patch({ ...schedule, bufferMinutes: event.target.value === '' ? '' : Number(event.target.value) })}
              />
            </label>
            <label className="od-field">
              <span>How far ahead customers can book (days)</span>
              <input
                type="number"
                inputMode="numeric"
                min={1}
                max={90}
                step={1}
                value={schedule.horizonDays}
                data-testid="hours-horizon"
                onChange={(event) => patch({ ...schedule, horizonDays: event.target.value === '' ? '' : Number(event.target.value) })}
              />
            </label>
            <label className="od-field">
              <span>Timezone</span>
              <input
                value={schedule.timezone || ''}
                autoCapitalize="none"
                spellCheck={false}
                data-testid="hours-timezone"
                onChange={(event) => patch({ ...schedule, timezone: event.target.value })}
              />
            </label>
            <label className="od-field is-wide">
              <span>Blackout dates</span>
              <textarea
                value={blackoutText}
                rows={3}
                placeholder="2026-12-25"
                spellCheck={false}
                data-testid="hours-blackouts"
                onChange={(event) => {
                  setBlackoutDraft(event.target.value)
                  setNote('')
                }}
              />
            </label>
          </div>
          <p className="od-hint">One date per line, YYYY-MM-DD. The shop is closed on those days.</p>
          <div className="od-actions">
            <button type="submit" className="od-review" data-testid="hours-save" disabled={busy}>
              {busy ? 'Saving…' : 'Save hours'}
            </button>
          </div>
        </form>
      ) : null}
      {error ? (
        <p className="od-error" role="alert" data-testid="hours-error">
          {error}
        </p>
      ) : null}
      {note ? (
        <p className="od-hint" role="status" data-testid="hours-note">
          {note}
        </p>
      ) : null}
    </section>
  )
}

export function OwnerFollowups() {
  const { schedule, setSchedule, error, setError, ready } = useOfficeLoad()
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)

  async function save(event) {
    event.preventDefault()
    if (!schedule || busy) return
    setBusy(true)
    setError('')
    setNote('')
    const result = await saveOffice(officeScheduleBody(schedule))
    setBusy(false)
    if (!result.ok || !result.body?.schedule) {
      setError(safeOfficeError(result.error))
      return
    }
    setSchedule(result.body.schedule)
    setNote('Follow-up emails saved.')
  }

  return (
    <section data-testid="followups-card">
      <header>
        <h2>Follow-up emails</h2>
      </header>
      <p className="od-hint">These emails include a link to unsubscribe. They are on unless you turn them off.</p>
      {!ready ? <p className="od-hint">Loading follow-ups…</p> : null}
      {schedule ? (
        <form className="od-office" onSubmit={(event) => void save(event)}>
          <label className="od-check" data-testid="followups-quotes">
            <input
              type="checkbox"
              checked={schedule.quoteFollowups !== false}
              onChange={(event) => setSchedule({ ...schedule, quoteFollowups: event.target.checked })}
            />
            <span>Email a quote reminder after 24 hours, and again after 72 hours, if they have not booked.</span>
          </label>
          <label className="od-check" data-testid="followups-reminders">
            <input
              type="checkbox"
              checked={schedule.appointmentReminders !== false}
              onChange={(event) => setSchedule({ ...schedule, appointmentReminders: event.target.checked })}
            />
            <span>Email a reminder about 24 hours before an appointment.</span>
          </label>
          <div className="od-actions">
            <button type="submit" className="od-review" data-testid="followups-save" disabled={busy}>
              {busy ? 'Saving…' : 'Save follow-ups'}
            </button>
          </div>
        </form>
      ) : null}
      {error ? (
        <p className="od-error" role="alert" data-testid="followups-error">
          {error}
        </p>
      ) : null}
      {note ? (
        <p className="od-hint" role="status" data-testid="followups-note">
          {note}
        </p>
      ) : null}
    </section>
  )
}

function applyVisits(body, setVisits) {
  if (Array.isArray(body?.visits)) setVisits(body.visits)
}

export function OwnerAppointments() {
  const [visits, setVisits] = useState([])
  const [slots, setSlots] = useState([])
  const [picked, setPicked] = useState({})
  const [error, setError] = useState('')
  const [note, setNote] = useState('')
  const [ready, setReady] = useState(false)
  const [busyId, setBusyId] = useState('')
  const [cancelId, setCancelId] = useState('')

  useEffect(() => {
    let stopped = false
    Promise.all([loadCalendar(), loadSlots()]).then(([list, open]) => {
      if (stopped) return
      setReady(true)
      if (!list.ok) {
        setError(safeOfficeError(list.error))
        return
      }
      applyVisits(list.body, setVisits)
      if (open.ok) setSlots(Array.isArray(open.body?.slots) ? open.body.slots : [])
    })
    return () => {
      stopped = true
    }
  }, [])

  const upcoming = visits.filter((visit) => isUpcomingVisit(visit))

  async function cancel(id) {
    if (busyId) return
    setBusyId(id)
    setError('')
    setNote('')
    const result = await cancelAppointment(id)
    setBusyId('')
    setCancelId('')
    if (!result.ok) {
      setError(safeOfficeError(result.error))
      return
    }
    applyVisits(result.body, setVisits)
    setNote('Appointment cancelled.')
    const open = await loadSlots()
    if (open.ok) setSlots(Array.isArray(open.body?.slots) ? open.body.slots : [])
  }

  async function reschedule(id) {
    const start = Number(picked[id])
    if (!Number.isFinite(start)) {
      setError('Choose a new time.')
      return
    }
    if (busyId) return
    setBusyId(id)
    setError('')
    setNote('')
    const result = await rescheduleAppointment(id, start)
    setBusyId('')
    if (!result.ok) {
      setError(safeOfficeError(result.error))
      return
    }
    applyVisits(result.body, setVisits)
    setPicked((current) => ({ ...current, [id]: '' }))
    setNote('Appointment rescheduled.')
    const open = await loadSlots()
    if (open.ok) setSlots(Array.isArray(open.body?.slots) ? open.body.slots : [])
  }

  return (
    <section className="od-card" data-testid="appointments-view">
      <header>
        <h2>Appointments</h2>
        <span>{upcoming.length === 1 ? '1 upcoming' : `${upcoming.length} upcoming`}</span>
      </header>
      <p className="od-hint">
        Approve a request or see the week in{' '}
        <a className="od-inline-link" href="#/bookings" data-testid="appointments-bookings-link">
          Bookings
        </a>
        .
      </p>
      {!ready ? <p className="od-hint">Loading appointments…</p> : null}
      {ready && upcoming.length === 0 ? (
        <div className="od-empty">
          <p data-testid="appointments-empty">No upcoming appointments. When a customer books an exact time, it shows up here.</p>
        </div>
      ) : null}
      <div className="od-list">
        {upcoming.map((visit) => {
          const id = visit.estimateId
          const mail = safeMail(visit.email)
          const when = visitWhen(visit)
          return (
            <article key={id} className="od-appt" data-testid="appointment-card">
              <div>
                <div className="od-row-top">
                  <strong>{visit.customerName || 'Customer'}</strong>
                  <span className={`od-status ${visit.status === 'booked' ? 'is-booked' : 'is-neutral'}`} data-testid="appointment-status">
                    {visitStatusLabel(visit.status)}
                  </span>
                </div>
                {when ? (
                  <p className="od-meta" data-testid="appointment-when">
                    {when}
                  </p>
                ) : null}
                {mail ? (
                  <p className="od-meta">
                    <a href={mail}>{visit.email}</a>
                  </p>
                ) : visit.email ? (
                  <p className="od-meta">{visit.email}</p>
                ) : null}
                {visit.notes ? <p className="od-hint">{visit.notes}</p> : null}
              </div>
              <div className="od-appt-actions">
                <button type="button" className="od-hold" data-testid="appointment-cancel" disabled={Boolean(busyId)} onClick={() => setCancelId(id)}>
                  Cancel
                </button>
                <label className="od-field">
                  <span className="od-sr">New time for {visit.customerName || 'customer'}</span>
                  <select
                    value={picked[id] || ''}
                    data-testid="appointment-slot"
                    disabled={Boolean(busyId)}
                    onChange={(event) => setPicked((current) => ({ ...current, [id]: event.target.value }))}
                  >
                    <option value="">New time</option>
                    {slots.map((slot) => (
                      <option key={slot.start} value={String(slot.start)}>
                        {slot.label}
                      </option>
                    ))}
                  </select>
                </label>
                <button type="button" className="od-review" data-testid="appointment-reschedule" disabled={Boolean(busyId)} onClick={() => void reschedule(id)}>
                  {busyId === id ? 'Saving…' : 'Reschedule'}
                </button>
              </div>
            </article>
          )
        })}
      </div>
      {error ? (
        <p className="od-error" role="alert" data-testid="appointments-error">
          {error}
        </p>
      ) : null}
      {note ? (
        <p className="od-hint" role="status" data-testid="appointments-note">
          {note}
        </p>
      ) : null}
      {cancelId ? (
        <div className="od-confirm" role="presentation" onClick={() => { if (!busyId) setCancelId('') }}>
          <div
            className="od-confirm-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="appointment-cancel-title"
            data-testid="appointment-cancel-dialog"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="appointment-cancel-title">Cancel appointment</h2>
            <p>Cancel this visit? The customer is emailed that the time is off the schedule.</p>
            <div className="od-confirm-actions">
              <button type="button" className="od-hold" disabled={Boolean(busyId)} onClick={() => setCancelId('')}>
                Keep
              </button>
              <button type="button" className="od-delete" data-testid="appointment-cancel-confirm" disabled={Boolean(busyId)} onClick={() => void cancel(cancelId)}>
                {busyId ? 'Cancelling…' : 'Cancel appointment'}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  )
}
