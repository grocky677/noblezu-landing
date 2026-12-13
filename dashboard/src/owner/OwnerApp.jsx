import { useEffect, useMemo, useState } from 'react'
import { clearOwnerSession } from '../auth'
import {
  HOMEOWNER_TRADES,
  approveSubmission,
  broadcastIntake,
  clearSubmissions,
  dashboardStats,
  formatMoney,
  formatWhen,
  isSameDay,
  readProfile,
  readSubmissions,
  subscribeIntake,
  writeProfile,
  writeSubmissions,
} from '@intake'

const VIEWS = [
  ['overview', 'Overview'],
  ['quotes', 'Reviews & Quotes'],
  ['clients', 'Clients'],
  ['messages', 'Messages'],
  ['calendar', 'Calendar'],
  ['settings', 'Settings'],
]

const TABS = [
  ['overview', 'Overview'],
  ['media', 'Call Media'],
  ['scope', 'Scope of Work'],
  ['estimate', 'Estimate'],
]

const FRAMES = [
  { t: '00:00', label: 'Approach' },
  { t: '00:18', label: 'Nameplate' },
  { t: '00:41', label: 'Fault area' },
]

const EMPTY_QUOTES = 'No pending quotes yet — new visual intake submissions from your quote link will appear here automatically.'

function todayLabel(now) {
  return new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric' }).format(now)
}

function monthTitle(now) {
  return new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(now)
}

function dayKey(date) {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`
}

function durationLabel(seconds) {
  if (!Number.isFinite(seconds)) return ''
  const total = Math.max(0, Math.round(seconds))
  const mins = Math.floor(total / 60)
  const secs = String(total % 60).padStart(2, '0')
  return `${mins}:${secs}`
}

export default function OwnerApp() {
  const [now] = useState(() => new Date())
  const [view, setView] = useState('overview')
  const [submissions, setSubmissions] = useState(() => readSubmissions())
  const [profile, setProfile] = useState(() => readProfile())
  const [openId, setOpenId] = useState(null)
  const [tab, setTab] = useState('overview')
  const [draft, setDraft] = useState(null)
  const [threadId, setThreadId] = useState(null)
  const [notice, setNotice] = useState('')

  useEffect(() => subscribeIntake(() => setSubmissions(readSubmissions())), [])

  useEffect(() => {
    if (!notice) return undefined
    const timer = window.setTimeout(() => setNotice(''), 8000)
    return () => window.clearTimeout(timer)
  }, [notice])

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape') setOpenId(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const stats = useMemo(() => dashboardStats(submissions, now.getTime()), [submissions, now])
  const pending = useMemo(() => submissions.filter((item) => item.status === 'pending'), [submissions])
  const approved = useMemo(() => submissions.filter((item) => item.status === 'approved'), [submissions])
  const schedule = useMemo(
    () => approved.filter((item) => item.booking && isSameDay(item.booking.start, now.getTime())),
    [approved, now],
  )
  const open = submissions.find((item) => item.id === openId) ?? null
  const threads = approved.filter((item) => item.message)
  const thread = threads.find((item) => item.id === threadId) ?? threads[0] ?? null

  const go = (id) => {
    setView(id)
    const next = `#/${id}`
    if (window.location.hash !== next) window.history.pushState(null, '', next)
  }

  useEffect(() => {
    const apply = () => {
      const id = window.location.hash.replace(/^#\/?/, '')
      if (VIEWS.some(([key]) => key === id)) setView(id)
    }
    apply()
    window.addEventListener('hashchange', apply)
    return () => window.removeEventListener('hashchange', apply)
  }, [])

  const openReview = (id) => {
    const current = submissions.find((item) => item.id === id)
    if (!current) return
    setDraft({
      lines: current.estimate.lines.map((line) => ({ ...line })),
      note: current.estimate.note,
    })
    setTab('overview')
    setOpenId(id)
  }

  const approve = () => {
    if (!open || !draft) return
    const next = approveSubmission(open, draft, Date.now())
    const list = submissions.map((item) => (item.id === next.id ? next : item))
    writeSubmissions(list)
    broadcastIntake({ type: 'upsert', id: next.id })
    setSubmissions(list)
    setOpenId(null)
    setView('overview')
    setNotice(`Quote approved and sent to ${next.name}.`)
  }

  const patchProfile = (patch) => {
    const next = { ...profile, ...patch }
    setProfile(next)
    writeProfile(next)
  }

  const clearLeads = () => {
    clearSubmissions()
    setSubmissions([])
    setOpenId(null)
    setNotice('Test leads cleared.')
  }

  const signOut = () => {
    clearOwnerSession()
    window.location.assign('/login')
  }

  const draftTotal = (draft?.lines ?? []).reduce((sum, line) => sum + (Number(line.amount) || 0), 0)

  return (
    <div className="owner" data-testid="owner-dashboard">
      <aside className="side">
        <div className="brand">
          <b>JET</b>
          <span>{profile.businessName.trim() || 'Owner desk'}</span>
        </div>
        <nav className="nav" aria-label="Owner">
          {VIEWS.map(([id, label]) => (
            <button key={id} type="button" aria-current={view === id ? 'page' : undefined} onClick={() => go(id)}>
              <span>{label}</span>
              {id === 'quotes' && stats.pending > 0 ? (
                <span className="count" data-testid="quotes-badge">
                  {stats.pending}
                </span>
              ) : null}
            </button>
          ))}
        </nav>
        <div className="side-foot">
          <a href="/demo" target="_blank" rel="noreferrer">
            Homeowner quote link
          </a>
          <button type="button" onClick={signOut}>
            Sign out
          </button>
        </div>
      </aside>

      <main className="main">
        <header className="top">
          <div>
            <p className="eyebrow">Owner dashboard</p>
            <h1>{VIEWS.find(([id]) => id === view)?.[1] ?? 'Overview'}</h1>
          </div>
          <p>{todayLabel(now)}</p>
        </header>
        {notice ? (
          <p className="notice" role="status">
            {notice}
          </p>
        ) : null}

        {view === 'overview' ? (
          <>
            <section className="kpis" aria-label="Today">
              <Kpi label="Today's Walkthroughs" value={String(stats.walkthroughs)} testid="kpi-walkthroughs" />
              <Kpi label="Pending Approvals" value={String(stats.pending)} testid="kpi-pending" />
              <Kpi label="Booked This Week" value={String(stats.booked)} testid="kpi-booked" />
              <Kpi label="Quoted Value" value={formatMoney(stats.quoted)} testid="kpi-quoted" />
            </section>
            <div className="split">
              <section className="card">
                <h2>Quotes Waiting for Approval</h2>
                {pending.length === 0 ? (
                  <div className="empty">
                    <p>{EMPTY_QUOTES}</p>
                  </div>
                ) : (
                  <div className="stack">
                    {pending.map((item) => (
                      <QuoteCard key={item.id} item={item} onReview={openReview} />
                    ))}
                  </div>
                )}
              </section>
              <section className="card">
                <h2>Today's Schedule</h2>
                {schedule.length === 0 ? (
                  <div className="empty">
                    <p>Nothing on the schedule today. Approved jobs appear here automatically.</p>
                  </div>
                ) : (
                  <ul className="agenda">
                    {schedule.map((item) => (
                      <ScheduleRow key={item.id} item={item} />
                    ))}
                  </ul>
                )}
              </section>
            </div>
          </>
        ) : null}

        {view === 'quotes' ? (
          <section className="list-page" data-testid="quotes-page">
            {submissions.length === 0 ? (
              <section className="card">
                <h2>Reviews & Quotes</h2>
                <div className="empty">
                  <p>{EMPTY_QUOTES}</p>
                </div>
              </section>
            ) : (
              <div className="stack">
                {[...pending, ...approved].map((item) => (
                  <QuoteCard key={item.id} item={item} onReview={openReview} />
                ))}
              </div>
            )}
          </section>
        ) : null}

        {view === 'clients' ? (
          <section className="list-page" data-testid="clients-page">
            {approved.length === 0 ? (
              <section className="card">
                <h2>Clients</h2>
                <div className="empty">
                  <p>No clients yet. Approving a quote adds the homeowner here.</p>
                </div>
              </section>
            ) : (
              approved.map((item) => (
                <article key={item.id} className="client" data-testid="client-card">
                  <header>
                    <h3>{item.name}</h3>
                    <span className="pill approved">Approved</span>
                  </header>
                  <p>
                    {item.phone} · {item.email}
                  </p>
                  <p>
                    {item.address} · {item.trade} · {item.equipment}
                  </p>
                  <p>{formatMoney(item.estimate.total)}</p>
                </article>
              ))
            )}
          </section>
        ) : null}

        {view === 'messages' ? (
          <section data-testid="messages-page">
            {threads.length === 0 ? (
              <section className="card">
                <h2>Messages</h2>
                <div className="empty">
                  <p>No messages yet. The official approved quote and booking link appear here after you approve.</p>
                </div>
              </section>
            ) : (
              <div className="messages">
                <div className="stack">
                  {threads.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className={thread?.id === item.id ? 'thread active' : 'thread'}
                      onClick={() => setThreadId(item.id)}
                    >
                      <h3>{item.name}</h3>
                      <p>Official quote approved</p>
                    </button>
                  ))}
                </div>
                {thread ? (
                  <article className="card" data-testid="message-thread">
                    <h2>{thread.name}</h2>
                    <p className="quiet">
                      {thread.equipment} · {formatMoney(thread.estimate.total)}
                    </p>
                    <p className="bubble">{thread.message}</p>
                    {thread.booking?.link ? (
                      <p>
                        <a href={thread.booking.link}>Booking link</a>
                      </p>
                    ) : null}
                  </article>
                ) : null}
              </div>
            )}
          </section>
        ) : null}

        {view === 'calendar' ? <Calendar now={now} approved={approved} /> : null}

        {view === 'settings' ? (
          <form
            className="set-card"
            data-testid="settings-page"
            onSubmit={(event) => {
              event.preventDefault()
              writeProfile(profile)
              setNotice('Owner profile saved.')
            }}
          >
            <p className="set-hint">Saved in this browser as jet_owner_profile. The labor rate prices the next free estimate.</p>
            <div className="set-grid">
              <label>
                Owner Name
                <input value={profile.ownerName} autoComplete="name" onChange={(event) => patchProfile({ ownerName: event.target.value })} />
              </label>
              <label>
                Business Name
                <input value={profile.businessName} autoComplete="organization" onChange={(event) => patchProfile({ businessName: event.target.value })} />
              </label>
              <label>
                Phone
                <input value={profile.phone} autoComplete="tel" inputMode="tel" onChange={(event) => patchProfile({ phone: event.target.value })} />
              </label>
              <label>
                Email
                <input type="email" value={profile.email} autoComplete="email" onChange={(event) => patchProfile({ email: event.target.value })} />
              </label>
              <fieldset className="trades">
                <legend>Active Trades</legend>
                {HOMEOWNER_TRADES.map((trade) => {
                  const checked = profile.trades.includes(trade)
                  return (
                    <label key={trade}>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => {
                          const trades = checked ? profile.trades.filter((item) => item !== trade) : [...profile.trades, trade]
                          patchProfile({ trades })
                        }}
                      />
                      {trade}
                    </label>
                  )
                })}
              </fieldset>
              <label>
                Default Labor Rate
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={profile.laborRate}
                  onChange={(event) => {
                    const raw = event.target.value
                    patchProfile({ laborRate: raw === '' ? 0 : Math.max(0, Number(raw) || 0) })
                  }}
                />
              </label>
            </div>
            <div className="clear-row">
              <p className="set-hint">Removes test walkthroughs, quotes, clients, messages, and calendar bookings. Your profile stays.</p>
              <button type="button" className="clear" data-testid="clear-test-leads" onClick={clearLeads}>
                Clear All Test Leads
              </button>
            </div>
          </form>
        ) : null}
      </main>

      {open && draft ? (
        <div className="veil" onMouseDown={(event) => { if (event.target === event.currentTarget) setOpenId(null) }}>
          <aside className="drawer" role="dialog" aria-modal="true" aria-labelledby="review-title" data-testid="review-drawer">
            <header className="drawer-head">
              <div>
                <p className="eyebrow">{open.trade}</p>
                <h2 id="review-title">{open.name}</h2>
              </div>
              <button type="button" className="icon-x" aria-label="Close review" onClick={() => setOpenId(null)}>
                ×
              </button>
            </header>
            <div className="tabs" role="tablist" aria-label="Review">
              {TABS.map(([id, label]) => (
                <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}>
                  {label}
                </button>
              ))}
            </div>
            <div className="drawer-body" role="tabpanel">
              {tab === 'overview' ? <OverviewTab item={open} /> : null}
              {tab === 'media' ? <MediaTab item={open} /> : null}
              {tab === 'scope' ? <ScopeTab item={open} /> : null}
              {tab === 'estimate' ? (
                <EstimateTab
                  item={open}
                  draft={draft}
                  total={draftTotal}
                  onChange={setDraft}
                />
              ) : null}
            </div>
            {tab === 'estimate' && open.status === 'pending' ? (
              <footer className="drawer-foot">
                <button type="button" className="action" onClick={approve}>
                  Approve & Send Quote
                </button>
              </footer>
            ) : null}
          </aside>
        </div>
      ) : null}
    </div>
  )
}

function Kpi({ label, value, testid }) {
  return (
    <article className="kpi">
      <span>{label}</span>
      <strong data-testid={testid}>{value}</strong>
    </article>
  )
}

function QuoteCard({ item, onReview }) {
  return (
    <article className="lead" data-testid="quote-card">
      <header>
        <h3>{item.name}</h3>
        <span className={item.status === 'approved' ? 'pill approved' : 'pill pending'}>
          {item.status === 'approved' ? 'Approved' : 'Pending approval'}
        </span>
      </header>
      <p>
        {item.trade} · {item.equipment}
      </p>
      <p>{item.issue}</p>
      <p className="quiet">{item.address}</p>
      <button type="button" className="action" onClick={() => onReview(item.id)}>
        Review & Watch →
      </button>
    </article>
  )
}

function ScheduleRow({ item }) {
  return (
    <li data-testid="schedule-item">
      <div>
        <strong>{formatWhen(item.booking.start)}</strong>
        <p>
          {item.name} · {item.trade} · {item.equipment}
        </p>
        <p>{item.address}</p>
      </div>
      <span className="pill approved">{formatMoney(item.estimate.total)}</span>
    </li>
  )
}

function Calendar({ now, approved }) {
  const year = now.getFullYear()
  const month = now.getMonth()
  const first = new Date(year, month, 1).getDay()
  const days = new Date(year, month + 1, 0).getDate()
  const cells = [...Array(first).fill(null), ...Array.from({ length: days }, (_, index) => index + 1)]
  const booked = new Set(
    approved
      .filter((item) => item.booking)
      .map((item) => dayKey(new Date(item.booking.start))),
  )
  const jobs = approved.filter((item) => item.booking)

  return (
    <section className="card" data-testid="calendar-page">
      <h2>{monthTitle(now)}</h2>
      <div className="month" aria-hidden="true">
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((label, index) => (
          <span key={`${label}-${index}`}>{label}</span>
        ))}
      </div>
      <div className="month" style={{ marginTop: '0.35rem' }}>
        {cells.map((day, index) => {
          if (!day) return <span key={`e-${index}`} />
          const date = new Date(year, month, day)
          const key = dayKey(date)
          const className = ['day', isSameDay(date.getTime(), now.getTime()) ? 'today' : '', booked.has(key) ? 'booked' : '']
            .filter(Boolean)
            .join(' ')
          return (
            <span key={key} className={className}>
              {day}
            </span>
          )
        })}
      </div>
      {jobs.length === 0 ? (
        <div className="empty">
          <p>No booked jobs yet. Approved visits show up on the calendar.</p>
        </div>
      ) : (
        <ul className="agenda">
          {jobs.map((item) => (
            <ScheduleRow key={item.id} item={item} />
          ))}
        </ul>
      )}
    </section>
  )
}

function OverviewTab({ item }) {
  return (
    <dl className="facts">
      <div>
        <dt>Homeowner</dt>
        <dd>{item.name}</dd>
      </div>
      <div>
        <dt>Phone</dt>
        <dd>
          <a href={`tel:${item.phone}`}>{item.phone}</a>
        </dd>
      </div>
      <div>
        <dt>Email</dt>
        <dd>{item.email}</dd>
      </div>
      <div>
        <dt>Address</dt>
        <dd>{item.address}</dd>
      </div>
      <div>
        <dt>Equipment</dt>
        <dd>{item.equipment}</dd>
      </div>
      <div>
        <dt>Issue</dt>
        <dd>{item.issue}</dd>
      </div>
      <div>
        <dt>Status</dt>
        <dd>
          <span className={item.status === 'approved' ? 'pill approved' : 'pill pending'}>
            {item.status === 'approved' ? 'Approved' : 'Pending approval'}
          </span>
        </dd>
      </div>
    </dl>
  )
}

function InspectionArt() {
  return (
    <svg viewBox="0 0 640 400" role="img" aria-label="Visual inspection frame">
      <rect width="640" height="400" fill="#0d0e12" />
      <circle cx="320" cy="188" r="108" fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="1.5" />
      <circle cx="320" cy="188" r="46" fill="none" stroke="rgba(255,255,255,0.7)" strokeWidth="1.5" />
      <path d="M320 62v28M320 286v28M194 188h28M418 188h28" stroke="rgba(255,255,255,0.7)" strokeWidth="1.5" />
      <rect x="250" y="250" width="140" height="78" rx="8" fill="none" stroke="rgba(255,255,255,0.45)" />
      <path d="M268 250v-28h104v28" fill="none" stroke="rgba(255,255,255,0.45)" />
    </svg>
  )
}

function MediaTab({ item }) {
  const still = item.photo || item.video?.thumbnail || ''
  return (
    <div>
      <div className="frame">
        {still ? <img src={still} alt={`${item.equipment} from the homeowner`} /> : <InspectionArt />}
        <span className="frame-tag">{still ? 'Homeowner upload' : 'Visual inspection'}</span>
      </div>
      <p className="media-note">
        {item.video
          ? `${item.video.name}${item.video.duration ? ` · ${durationLabel(item.video.duration)}` : ''} · preview frame only`
          : item.photo
            ? 'Photo from the homeowner intake.'
            : 'No photo or video was attached. This is a clean inspection frame for the intake.'}
      </p>
      <ol className="film" aria-label="Keyframe timeline">
        {FRAMES.map((frame) => (
          <li key={frame.t}>
            <span className="film-still">{still ? <img src={still} alt="" /> : <i />}</span>
            <span>{frame.t}</span>
            <b>{frame.label}</b>
          </li>
        ))}
      </ol>
    </div>
  )
}

function ScopeTab({ item }) {
  return (
    <div>
      <p className="eyebrow">Submitted issue</p>
      <blockquote className="scope-issue">{item.issue}</blockquote>
      <p className="eyebrow" style={{ marginTop: '1rem' }}>
        AI diagnostic scope
      </p>
      <ul className="scope-list">
        {item.scope.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </div>
  )
}

function EstimateTab({ item, draft, total, onChange }) {
  const pending = item.status === 'pending'
  return (
    <div data-testid="estimate-tab">
      <p className="eyebrow">{pending ? 'Free Estimate · pending owner approval' : 'Approved quote'}</p>
      <h3 style={{ margin: '0.35rem 0 0', fontSize: '1.15rem' }}>{item.estimate.headline}</h3>
      <div className="lines">
        {draft.lines.map((line) => (
          <label key={line.id} className="line">
            <span>{line.label}</span>
            <input
              type="number"
              min="0"
              step="1"
              aria-label={`${line.label} price`}
              value={line.amount}
              disabled={!pending}
              onChange={(event) => {
                const amount = event.target.value === '' ? 0 : Math.max(0, Math.round(Number(event.target.value) || 0))
                onChange({
                  ...draft,
                  lines: draft.lines.map((entry) => (entry.id === line.id ? { ...entry, amount } : entry)),
                })
              }}
            />
          </label>
        ))}
      </div>
      <label className="note-field" style={{ marginTop: '0.9rem' }}>
        Note
        <textarea
          value={draft.note}
          disabled={!pending}
          onChange={(event) => onChange({ ...draft, note: event.target.value })}
        />
      </label>
      <p className="total-row">
        <span>{item.estimate.label} total</span>
        <strong>{formatMoney(total)}</strong>
      </p>
    </div>
  )
}
