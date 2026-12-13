import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { clearOwnerSession } from '../auth'
import {
  TRADES,
  approveSubmission,
  cleanNarrative,
  clearSubmissions,
  fetchRemoteEstimates,
  getSubmissionsSnapshot,
  holdSubmission,
  loadProfile,
  money,
  quoteTotal,
  saveProfile,
  subscribeSubmissions,
} from '../../../src/liveIntake.ts'
import './owner.css'

const NAV = [
  { id: 'overview', label: 'Overview' },
  { id: 'reviews', label: 'Reviews & Quotes' },
  { id: 'clients', label: 'Clients' },
  { id: 'messages', label: 'Messages' },
  { id: 'calendar', label: 'Calendar' },
  { id: 'settings', label: 'Settings' },
]

const EMPTY_QUOTES = 'No pending quotes yet — new visual intake submissions from your quote link will appear here automatically.'

const DEFAULT_CHAPTERS = [
  { id: 'arrival', label: 'Arrival', seconds: 0 },
  { id: 'equipment', label: 'Equipment', seconds: 12 },
  { id: 'issue', label: 'Issue', seconds: 28 },
  { id: 'safety', label: 'Safety', seconds: 41 },
]

function viewFromHash() {
  const id = window.location.hash.replace(/^#\/?/, '').split('?')[0]
  return NAV.some((item) => item.id === id) ? id : 'overview'
}

function parseDate(value) {
  if (!value) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

function sameDay(value, day) {
  const date = parseDate(value)
  if (!date) return false
  return date.getFullYear() === day.getFullYear() && date.getMonth() === day.getMonth() && date.getDate() === day.getDate()
}

function startOfWeek(day) {
  const date = new Date(day)
  date.setHours(0, 0, 0, 0)
  const weekday = date.getDay()
  const mondayOffset = weekday === 0 ? -6 : 1 - weekday
  date.setDate(date.getDate() + mondayOffset)
  return date
}

function addDays(day, count) {
  const date = new Date(day)
  date.setDate(date.getDate() + count)
  return date
}

function timeLabel(value) {
  const date = parseDate(value)
  if (!date) return ''
  return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
}

function whenLabel(value) {
  const date = parseDate(value)
  if (!date) return ''
  return date.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
}

function shopName(profile, submission) {
  return submission?.businessName || profile.businessName || 'Your shop'
}

function statusLabel(status) {
  if (status === 'approved') return 'Approved'
  if (status === 'hold') return 'Needs info'
  return 'Pending approval'
}

function statusClass(status) {
  if (status === 'approved') return 'is-approved'
  if (status === 'hold') return 'is-hold'
  return 'is-pending'
}

function leadSummary(submission) {
  const headline = submission.overview?.headline
  if (typeof headline === 'string' && headline.trim()) return headline.trim()
  return cleanNarrative(submission.summary || submission.issue)
}

function clock(seconds) {
  const total = Math.max(0, Math.round(Number(seconds) || 0))
  const minutes = Math.floor(total / 60)
  const remain = total % 60
  return `${minutes}:${String(remain).padStart(2, '0')}`
}

function readStamp(value) {
  if (typeof value === 'number' && Number.isFinite(value) && value >= 0) return value
  if (typeof value !== 'string') return null
  const text = value.trim()
  if (/^\d+(\.\d+)?$/.test(text)) return Number(text)
  const parts = text.split(':')
  if (parts.length < 2 || parts.length > 3) return null
  const nums = parts.map((part) => Number(part))
  if (nums.some((num) => !Number.isFinite(num) || num < 0)) return null
  if (parts.length === 2) return nums[0] * 60 + nums[1]
  return nums[0] * 3600 + nums[1] * 60 + nums[2]
}

function photoSrc(value) {
  if (typeof value !== 'string') return ''
  const trimmed = value.trim()
  if (trimmed.startsWith('data:image/')) return trimmed
  if (/^https:\/\//i.test(trimmed) && !/\.(mp4|webm|mov|m4v|ogg)(\?|#|$)/i.test(trimmed)) return trimmed
  return ''
}

function videoSource(estimate) {
  const media = estimate?.media
  const nested = media && typeof media.videoUrl === 'string' ? media.videoUrl : ''
  const candidates = [estimate?.videoUrl, nested, estimate?.recordingUrl]
  for (const candidate of candidates) {
    if (typeof candidate === 'string' && /^https:\/\//i.test(candidate.trim())) return candidate.trim()
  }
  return ''
}

function asChapter(entry, index) {
  if (typeof entry === 'string') {
    const label = entry.trim()
    if (!label) return null
    const known = DEFAULT_CHAPTERS.find((item) => item.label.toLowerCase() === label.toLowerCase())
    return { id: `chapter-${index}`, label, seconds: known ? known.seconds : 0 }
  }
  if (!entry || typeof entry !== 'object') return null
  const label = [entry.label, entry.title, entry.name].find((value) => typeof value === 'string' && value.trim()) || ''
  const seconds = readStamp(entry.timestampSec ?? entry.seconds ?? entry.t ?? entry.time ?? entry.start)
  const known = DEFAULT_CHAPTERS.find((item) => item.label.toLowerCase() === label.trim().toLowerCase())
  if (!label.trim() && seconds == null) return null
  return {
    id: typeof entry.id === 'string' && entry.id.trim() ? entry.id.trim() : `chapter-${index}`,
    label: label.trim() || known?.label || `Chapter ${index + 1}`,
    seconds: seconds ?? known?.seconds ?? 0,
  }
}

function chaptersFor(estimate, hasVideo) {
  if (!hasVideo) return []
  const nested = estimate?.media && Array.isArray(estimate.media.chapters) ? estimate.media.chapters : null
  const own = Array.isArray(estimate?.chapters) && estimate.chapters.length ? estimate.chapters : null
  const raw = own || (nested && nested.length ? nested : null)
  if (!raw) return DEFAULT_CHAPTERS
  const chapters = raw.map((entry, index) => asChapter(entry, index)).filter(Boolean)
  return chapters.length ? chapters : DEFAULT_CHAPTERS
}

function asPhoto(entry) {
  if (typeof entry === 'string') {
    const url = photoSrc(entry)
    return url ? { url, label: 'Captured photo', timestampSec: null } : null
  }
  if (!entry || typeof entry !== 'object') return null
  const type = typeof entry.type === 'string' ? entry.type.toLowerCase() : ''
  if (type.includes('video') || type.includes('recording')) return null
  const url = photoSrc(entry.url) || photoSrc(entry.dataUrl) || photoSrc(entry.src) || photoSrc(entry.image)
  if (!url) return null
  const label = [entry.label, entry.title, entry.name, entry.caption].find((value) => typeof value === 'string' && value.trim())
  return {
    url,
    label: label ? label.trim() : 'Captured photo',
    timestampSec: readStamp(entry.timestampSec ?? entry.seconds ?? entry.t ?? entry.time ?? entry.timestamp),
  }
}

function photosFor(estimate) {
  const nested = estimate?.media && Array.isArray(estimate.media.photos) ? estimate.media.photos : null
  const frames = Array.isArray(estimate?.frames) ? estimate.frames : null
  const own = Array.isArray(estimate?.photos) && estimate.photos.length ? estimate.photos : null
  const raw = own || (nested && nested.length ? nested : null) || (frames && frames.length ? frames : null) || []
  const photos = []
  const seen = new Set()
  for (const entry of raw) {
    const photo = asPhoto(entry)
    if (!photo || seen.has(photo.url)) continue
    seen.add(photo.url)
    photos.push(photo)
  }
  if (photos.length) return photos
  const media = estimate?.media
  if (media?.kind === 'photo' && photoSrc(media.dataUrl)) {
    return [{ url: media.dataUrl, label: media.name || 'Customer photo', timestampSec: null }]
  }
  if (media?.kind === 'video' && typeof media.thumbnailDataUrl === 'string' && media.thumbnailDataUrl.startsWith('data:image/')) {
    return [{ url: media.thumbnailDataUrl, label: 'Captured frame', timestampSec: null }]
  }
  return photos
}

function mergeIntake(local, remote) {
  const byId = new Map()
  for (const item of remote) byId.set(item.id, item)
  for (const item of local) byId.set(item.id, item)
  return [...byId.values()].sort((a, b) => (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0))
}

export default function OwnerApp() {
  const localSubmissions = useSyncExternalStore(subscribeSubmissions, getSubmissionsSnapshot, getSubmissionsSnapshot)
  const [remoteSubmissions, setRemoteSubmissions] = useState([])
  const submissions = useMemo(
    () => mergeIntake(localSubmissions, remoteSubmissions),
    [localSubmissions, remoteSubmissions],
  )
  const [view, setView] = useState(viewFromHash)
  const [openId, setOpenId] = useState(null)
  const [banner, setBanner] = useState('')
  const [profile, setProfile] = useState(loadProfile)

  useEffect(() => {
    document.documentElement.dataset.theme = 'dark'
    document.documentElement.dataset.design = 'jet'
  }, [])

  useEffect(() => {
    const onHash = () => setView(viewFromHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => {
    let stopped = false
    let timer = 0
    const pull = () => {
      if (stopped || document.visibilityState === 'hidden') return
      fetchRemoteEstimates().then((next) => {
        if (!stopped && next) setRemoteSubmissions(next)
      })
    }
    const tick = () => {
      pull()
      timer = window.setTimeout(tick, 5000)
    }
    pull()
    timer = window.setTimeout(tick, 5000)
    const onFocus = () => pull()
    const onVisible = () => {
      if (document.visibilityState === 'visible') pull()
    }
    window.addEventListener('focus', onFocus)
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      stopped = true
      window.clearTimeout(timer)
      window.removeEventListener('focus', onFocus)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])

  const pending = submissions.filter((item) => item.status === 'pending')
  const approved = submissions.filter((item) => item.status === 'approved')
  const open = submissions.find((item) => item.id === openId) ?? null
  const titles = {
    overview: 'Overview',
    reviews: 'Reviews & Quotes',
    clients: 'Clients',
    messages: 'Messages',
    calendar: 'Calendar',
    settings: 'Settings',
  }

  const go = (id) => {
    setView(id)
    const next = `#/${id}`
    if (window.location.hash !== next) window.history.pushState(null, '', next)
  }

  const updateProfile = (next) => setProfile(saveProfile(next))

  return (
    <div className="od" data-testid="owner-dashboard">
      <aside className="od-side">
        <div className="od-brand">
          <strong>Jet</strong>
          <span>Owner dashboard</span>
        </div>
        <nav className="od-nav" aria-label="Dashboard">
          {NAV.map((item) => (
            <button key={item.id} type="button" aria-current={view === item.id ? 'page' : undefined} onClick={() => go(item.id)} data-testid={item.id === 'reviews' ? 'nav-reviews' : undefined}>
              {item.label}
              {item.id === 'reviews' && pending.length > 0 ? (
                <span className="od-count" data-testid="reviews-badge">
                  {pending.length}
                </span>
              ) : null}
            </button>
          ))}
        </nav>
        <div className="od-side-foot">
          <a className="od-quote-link" href="/quote" target="_blank" rel="noreferrer" data-testid="homeowner-quote-link">
            Homeowner quote link
          </a>
          <button
            type="button"
            className="od-signout"
            onClick={() => {
              clearOwnerSession()
              window.location.assign('/login')
            }}
          >
            Sign out
          </button>
        </div>
      </aside>
      <main className="od-main">
        <header className="od-top">
          <div>
            <p className="od-kicker">Live intake</p>
            <h1>{titles[view]}</h1>
          </div>
          <p className="od-quiet">{profile.businessName || 'No business name yet'}</p>
        </header>
        {banner ? (
          <p className="od-banner" role="status" data-testid="approval-banner">
            {banner}
          </p>
        ) : null}
        {view === 'overview' ? (
          <Overview submissions={submissions} pending={pending} onReview={setOpenId} />
        ) : null}
        {view === 'reviews' ? <Reviews submissions={submissions} onReview={setOpenId} /> : null}
        {view === 'clients' ? <Clients approved={approved} /> : null}
        {view === 'messages' ? <Messages approved={approved} profile={profile} /> : null}
        {view === 'calendar' ? <Calendar submissions={approved} /> : null}
        {view === 'settings' ? (
          <Settings
            profile={profile}
            onChange={updateProfile}
            onClear={() => {
              clearSubmissions()
              setRemoteSubmissions([])
              setOpenId(null)
              setBanner('Test leads cleared.')
            }}
          />
        ) : null}
      </main>
      {open ? (
        <Drawer
          key={open.id}
          submission={open}
          onClose={() => setOpenId(null)}
          onApproved={(saved) => {
            setOpenId(null)
            setBanner(`Quote approved and sent to ${saved.name}.`)
            go('overview')
          }}
          onHeld={(saved) => {
            setOpenId(null)
            setBanner(`Quote held for ${saved.name}.`)
            go('overview')
          }}
        />
      ) : null}
    </div>
  )
}

function Kpis({ submissions }) {
  const today = new Date()
  const weekStart = startOfWeek(today)
  const weekEnd = addDays(weekStart, 7)
  const walkthroughs = submissions.filter((item) => sameDay(item.createdAt, today)).length
  const pending = submissions.filter((item) => item.status === 'pending').length
  const booked = submissions.filter((item) => {
    const approvedAt = parseDate(item.approvedAt)
    return item.status === 'approved' && approvedAt && approvedAt >= weekStart && approvedAt < weekEnd
  })
  const quoted = submissions.filter((item) => item.status === 'approved').reduce((sum, item) => sum + quoteTotal(item), 0)
  const cards = [
    ['kpi-walkthroughs', "Today's Walkthroughs", String(walkthroughs)],
    ['kpi-pending', 'Pending Approvals', String(pending)],
    ['kpi-booked', 'Booked This Week', String(booked.length)],
    ['kpi-quoted', 'Quoted Value', money(quoted)],
  ]
  return (
    <section className="od-kpis" aria-label="Shop totals">
      {cards.map(([id, label, value]) => (
        <article key={id} className="od-kpi" data-testid={id}>
          <p>{label}</p>
          <strong>{value}</strong>
        </article>
      ))}
    </section>
  )
}

function Overview({ submissions, pending, onReview }) {
  const todayJobs = submissions.filter((item) => item.status === 'approved' && sameDay(item.scheduledFor, new Date()))
  return (
    <>
      <Kpis submissions={submissions} />
      <div className="od-split">
        <section className="od-card">
          <header>
            <h2>Quotes Waiting for Approval</h2>
          </header>
          {pending.length === 0 ? (
            <div className="od-empty">
              <p data-testid="empty-quotes">
                {submissions.length === 0
                  ? EMPTY_QUOTES
                  : 'No quotes waiting for approval. New visual intake submissions from your quote link will appear here automatically.'}
              </p>
            </div>
          ) : (
            <div className="od-stack">
              {pending.map((item) => (
                <Lead key={item.id} submission={item} onReview={onReview} />
              ))}
            </div>
          )}
        </section>
        <section className="od-card">
          <header>
            <h2>Today's Schedule</h2>
          </header>
          {todayJobs.length === 0 ? (
            <div className="od-empty">
              <p>Nothing booked today. Approved visits show up here after you send the official quote.</p>
            </div>
          ) : (
            <div className="od-stack">
              {todayJobs.map((item) => (
                <article key={item.id} className="od-job" data-testid="today-job">
                  <span>{timeLabel(item.scheduledFor)}</span>
                  <strong>{item.name}</strong>
                  <small>
                    {item.trade} · {item.equipment}
                  </small>
                  <p>{item.address}</p>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  )
}

function Lead({ submission, onReview }) {
  return (
    <article className="od-lead">
      <div>
        <div className="od-lead-top">
          <strong>{submission.name}</strong>
          <span className="od-pill">{submission.trade}</span>
        </div>
        <p>{leadSummary(submission)}</p>
        <small className="od-meta">
          {submission.address} · {submission.phone}
        </small>
      </div>
      <div className="od-lead-side">
        <b>{money(quoteTotal(submission))}</b>
        <span className="od-meta">Free estimate</span>
        <button type="button" className="od-review" data-testid="review-watch" onClick={() => onReview(submission.id)}>
          Review & Watch →
        </button>
      </div>
    </article>
  )
}

function Reviews({ submissions, onReview }) {
  return (
    <section className="od-card">
      <header>
        <h2>Reviews & Quotes</h2>
      </header>
      {submissions.length === 0 ? (
        <div className="od-empty">
          <p>No quotes yet. When a homeowner submits the free quote link, the estimate shows up here for your approval.</p>
        </div>
      ) : (
        <div className="od-list">
          {submissions.map((item) => (
            <article key={item.id} className="od-row">
              <div>
                <div className="od-row-top">
                  <strong>{item.name}</strong>
                  <span className={`od-status ${statusClass(item.status)}`}>
                    {statusLabel(item.status)}
                  </span>
                </div>
                <p>{leadSummary(item)}</p>
                <small className="od-meta">
                  {item.trade} · {item.equipment} · {whenLabel(item.createdAt)}
                </small>
              </div>
              <div className="od-row-side">
                <b>{money(quoteTotal(item))}</b>
                {item.status === 'approved' ? (
                  <span className="od-meta">Sent {whenLabel(item.approvedAt)}</span>
                ) : (
                  <button type="button" className="od-review" data-testid="review-watch" onClick={() => onReview(item.id)}>
                    Review & Watch →
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}

function Clients({ approved }) {
  return (
    <section className="od-card">
      <header>
        <h2>Clients</h2>
      </header>
      {approved.length === 0 ? (
        <div className="od-empty">
          <p>No clients yet. Homeowners appear here after you approve their quote.</p>
        </div>
      ) : (
        <div className="od-list">
          {approved.map((item) => (
            <article key={item.id} className="od-row" data-testid="client-row">
              <div>
                <div className="od-row-top">
                  <strong>{item.name}</strong>
                  <span className="od-status is-approved">Booked</span>
                </div>
                <p>{item.address}</p>
                <small className="od-meta">
                  {item.phone} · {item.email}
                </small>
              </div>
              <div className="od-row-side">
                <b>{money(quoteTotal(item))}</b>
                <span className="od-meta">{item.trade}</span>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}

function Messages({ approved, profile }) {
  return (
    <section className="od-card">
      <header>
        <h2>Messages</h2>
      </header>
      {approved.length === 0 ? (
        <div className="od-empty">
          <p>No messages yet. Approving a quote sends the official estimate and booking link here.</p>
        </div>
      ) : (
        <div className="od-list">
          {approved.map((item) => (
            <article key={item.id} className="od-message" data-testid="message-row">
              <div>
                <div className="od-row-top">
                  <strong>Official quote · {item.name}</strong>
                  <span className="od-meta">{whenLabel(item.approvedAt)}</span>
                </div>
                <p>
                  {shopName(profile, item)} approved the quote for {item.equipment.toLowerCase()} work at {item.address}.
                </p>
                <ul className="od-lines">
                  {item.lines.map((line) => (
                    <li key={line.id} className="od-line">
                      <span>
                        {line.label}
                        <small>{line.detail}</small>
                      </span>
                      <b>{money(line.price)}</b>
                    </li>
                  ))}
                </ul>
                <p className="od-sent">
                  Total {money(quoteTotal(item))}.{' '}
                  <a href="/dashboard/#/calendar">Booking link</a> for the visit.
                </p>
                {item.note ? <p className="od-hint">{item.note}</p> : null}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}

function Calendar({ submissions }) {
  const start = startOfWeek(new Date())
  const days = Array.from({ length: 7 }, (_, index) => addDays(start, index))
  const jobs = submissions.filter((item) => item.scheduledFor)
  return (
    <section className="od-card">
      <header>
        <h2>Calendar</h2>
        <span>This week</span>
      </header>
      {jobs.length === 0 ? (
        <div className="od-empty">
          <p>No booked jobs yet. Approve a quote and the visit is added to this calendar.</p>
        </div>
      ) : (
        <div className="od-week">
          {days.map((day) => {
            const dayJobs = jobs.filter((item) => sameDay(item.scheduledFor, day))
            const today = sameDay(day.toISOString(), new Date())
            return (
              <section key={day.toISOString()} className={today ? 'od-day is-today' : 'od-day'}>
                <header>
                  <span>{day.toLocaleDateString('en-US', { weekday: 'short' })}</span>
                  <b>{day.getDate()}</b>
                </header>
                {dayJobs.map((item) => (
                  <article key={item.id} className="od-job" data-testid="calendar-job">
                    <span>{timeLabel(item.scheduledFor)}</span>
                    <strong>{item.name}</strong>
                    <small>
                      {item.trade} · {money(quoteTotal(item))}
                    </small>
                  </article>
                ))}
              </section>
            )
          })}
        </div>
      )}
    </section>
  )
}

function Settings({ profile, onChange, onClear }) {
  const set = (key, value) => onChange({ ...profile, [key]: value })
  const toggleTrade = (trade) => {
    const trades = TRADES.filter((item) => (item === trade ? !profile.trades.includes(trade) : profile.trades.includes(item)))
    onChange({ ...profile, trades })
  }
  return (
    <div className="od-settings">
      <section>
        <header>
          <h2>Shop profile</h2>
        </header>
        <div className="od-fields">
          <label className="od-field">
            <span>Owner Name</span>
            <input value={profile.ownerName} autoComplete="name" onChange={(event) => set('ownerName', event.target.value)} />
          </label>
          <label className="od-field">
            <span>Business Name</span>
            <input value={profile.businessName} autoComplete="organization" onChange={(event) => set('businessName', event.target.value)} />
          </label>
          <label className="od-field">
            <span>Phone</span>
            <input value={profile.phone} autoComplete="tel" inputMode="tel" onChange={(event) => set('phone', event.target.value)} />
          </label>
          <label className="od-field">
            <span>Email</span>
            <input value={profile.email} autoComplete="email" inputMode="email" onChange={(event) => set('email', event.target.value)} />
          </label>
          <div className="od-field is-wide">
            <span>Active Trades</span>
            <div className="od-chips">
              {TRADES.map((trade) => (
                <label key={trade} className="od-chip">
                  <input type="checkbox" checked={profile.trades.includes(trade)} onChange={() => toggleTrade(trade)} />
                  {trade}
                </label>
              ))}
            </div>
          </div>
          <label className="od-field">
            <span>Default Labor Rate</span>
            <input
              value={profile.laborRate}
              inputMode="numeric"
              onChange={(event) => {
                const digits = event.target.value.replace(/[^\d]/g, '').slice(0, 4)
                if (digits === '') return
                set('laborRate', Number(digits))
              }}
            />
          </label>
        </div>
        <p className="od-hint">Saved on this device. New free estimates use this labor rate.</p>
      </section>
      <section>
        <header>
          <h2>Test data</h2>
        </header>
        <p className="od-hint">Remove quote-link submissions, clients, messages, and calendar visits. The shop profile stays.</p>
        <button type="button" className="od-clear" data-testid="clear-test-leads" onClick={onClear}>
          Clear All Test Leads
        </button>
      </section>
    </div>
  )
}

function hasOverview(overview) {
  if (!overview || typeof overview !== 'object') return false
  return Boolean(
    overview.headline ||
      overview.problemSummary ||
      overview.recommendedAction ||
      overview.affectedAreas?.length ||
      overview.keyFindings?.length,
  )
}

function OverviewPanel({ submission }) {
  const overview = hasOverview(submission.overview) ? submission.overview : null
  const fallback = cleanNarrative(submission.summary || submission.issue)
  return (
    <>
      {overview ? (
        <section className="od-analysis" data-testid="professional-overview">
          {overview.headline ? <h3 className="od-headline">{overview.headline}</h3> : null}
          {overview.problemSummary ? <p className="od-problem">{overview.problemSummary}</p> : null}
          {overview.affectedAreas?.length ? (
            <div>
              <p className="od-label">Affected Areas</p>
              <div className="od-pills" data-testid="affected-areas">
                {overview.affectedAreas.map((area) => (
                  <span key={area}>{area}</span>
                ))}
              </div>
            </div>
          ) : null}
          {overview.keyFindings?.length ? (
            <div>
              <p className="od-label">Key Findings</p>
              <ul className="od-findings" data-testid="key-findings">
                {overview.keyFindings.map((finding) => (
                  <li key={finding}>{finding}</li>
                ))}
              </ul>
            </div>
          ) : null}
          {overview.recommendedAction ? (
            <div className="od-next" data-testid="recommended-action">
              <p className="od-label">Recommended Next Step</p>
              <p>{overview.recommendedAction}</p>
            </div>
          ) : null}
        </section>
      ) : (
        <section className="od-fallback" data-testid="issue-fallback">
          <p className="od-label">Issue</p>
          <p>{fallback}</p>
        </section>
      )}
      <dl className="od-facts">
        <dt>Homeowner</dt>
        <dd>{submission.name}</dd>
        <dt>Phone</dt>
        <dd>{submission.phone}</dd>
        <dt>Email</dt>
        <dd>{submission.email}</dd>
        <dt>Address</dt>
        <dd>{submission.address}</dd>
        <dt>Trade</dt>
        <dd>{submission.trade}</dd>
        <dt>Equipment</dt>
        <dd>{submission.equipment}</dd>
        <dt>Status</dt>
        <dd>
          <span className={`od-status ${statusClass(submission.status)}`}>{statusLabel(submission.status)}</span>
        </dd>
      </dl>
    </>
  )
}

function PhotoLightbox({ photo, onClose }) {
  useEffect(() => {
    const onKey = (event) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      event.stopPropagation()
      onClose()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [onClose])

  return (
    <div className="od-lightbox" role="dialog" aria-modal="true" aria-label={photo.label || 'Captured photo'} data-testid="photo-lightbox" onClick={onClose}>
      <div className="od-lightbox-card" onClick={(event) => event.stopPropagation()}>
        <button type="button" className="od-close" onClick={onClose}>
          Close
        </button>
        <img src={photo.url} alt={photo.label || 'Captured photo'} />
        <p>
          <strong>{photo.label || 'Captured photo'}</strong>
          {photo.timestampSec != null ? <span>{clock(photo.timestampSec)}</span> : null}
        </p>
      </div>
    </div>
  )
}

function CallMedia({ submission }) {
  const videoRef = useRef(null)
  const pendingSeek = useRef(null)
  const videoUrl = videoSource(submission)
  const chapters = useMemo(() => chaptersFor(submission, Boolean(videoUrl)), [submission, videoUrl])
  const photos = useMemo(() => photosFor(submission), [submission])
  const [active, setActive] = useState(0)
  const [photo, setPhoto] = useState(null)
  const [failureUrl, setFailureUrl] = useState('')
  const broken = Boolean(videoUrl) && failureUrl === videoUrl
  const poster = photos[0]?.url || ''

  useEffect(() => {
    const video = videoRef.current
    if (!video || !chapters.length) return undefined
    const onTime = () => {
      const now = video.currentTime || 0
      if (pendingSeek.current != null) {
        if (Math.abs(now - pendingSeek.current) > 0.35) return
        pendingSeek.current = null
      }
      let index = 0
      chapters.forEach((chapter, chapterIndex) => {
        if (now + 0.05 >= chapter.seconds) index = chapterIndex
      })
      setActive((current) => (current === index ? current : index))
    }
    video.addEventListener('timeupdate', onTime)
    video.addEventListener('seeked', onTime)
    return () => {
      video.removeEventListener('timeupdate', onTime)
      video.removeEventListener('seeked', onTime)
    }
  }, [chapters, videoUrl])

  const seekChapter = (chapter, index) => {
    setActive(index)
    const video = videoRef.current
    if (!video) return
    const stamp = Number(chapter.seconds) || 0
    pendingSeek.current = stamp
    const play = () => {
      const pending = video.play()
      if (pending && typeof pending.catch === 'function') pending.catch(() => {})
    }
    const apply = () => {
      video.currentTime = stamp
      play()
    }
    if (video.readyState >= 1) {
      apply()
      return
    }
    video.addEventListener('loadedmetadata', apply, { once: true })
    play()
  }

  return (
    <div className="od-call-media" data-testid="call-media">
      {videoUrl ? (
        <div className="od-player">
          {broken ? (
            <div className="od-player-empty" role="status">
              <p>This recording could not be loaded. Refresh the lead and try the video again.</p>
            </div>
          ) : (
            <video
              ref={videoRef}
              controls
              playsInline
              preload="metadata"
              src={videoUrl}
              poster={poster || undefined}
              data-testid="call-video"
              aria-label="Call recording"
              onError={(event) => {
                const mediaError = event.currentTarget.error
                if (!mediaError || mediaError.code === 1) return
                setFailureUrl(videoUrl)
              }}
            />
          )}
          {submission.hasAudio !== false ? (
            <p className="od-audio-badge" data-testid="audio-badge">
              Includes customer + AI voice audio
            </p>
          ) : null}
          <div className="od-timeline" data-testid="keyframe-timeline">
            {chapters.map((chapter, index) => (
              <button
                key={chapter.id}
                type="button"
                data-testid={`chapter-${chapter.id}`}
                aria-current={index === active ? 'true' : undefined}
                onClick={() => seekChapter(chapter, index)}
              >
                <span>{clock(chapter.seconds)}</span>
                <strong>{chapter.label}</strong>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="od-player-empty" data-testid="no-video">
          <p>No video recording was saved for this call.</p>
        </div>
      )}
      {photos.length ? (
        <section className="od-photos" data-testid="photo-gallery">
          <h3>Captured Photos</h3>
          <div className="od-photo-grid">
            {photos.map((item, index) => (
              <button key={`${item.label}-${index}`} type="button" className="od-photo" onClick={() => setPhoto(item)}>
                <img src={item.url} alt={item.label} />
                <span>{item.label}</span>
                {item.timestampSec != null ? <time>{clock(item.timestampSec)}</time> : null}
              </button>
            ))}
          </div>
        </section>
      ) : null}
      {photo ? <PhotoLightbox photo={photo} onClose={() => setPhoto(null)} /> : null}
    </div>
  )
}

function Drawer({ submission, onClose, onApproved, onHeld }) {
  const [tab, setTab] = useState('overview')
  const [lines, setLines] = useState(() => submission.lines.map((line) => ({ ...line })))
  const [note, setNote] = useState(submission.note)

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const tabs = [
    ['overview', 'Overview'],
    ['media', 'Call Media'],
    ['scope', 'Scope of Work'],
    ['estimate', 'Estimate'],
  ]

  return (
    <>
      <button type="button" className="od-scrim" aria-label="Close review" onClick={onClose} />
      <aside className="od-drawer" role="dialog" aria-modal="true" aria-labelledby="review-title" data-testid="review-drawer">
        <div className="od-drawer-head">
          <div>
            <p className="od-kicker">Review</p>
            <h2 id="review-title">{submission.name}</h2>
          </div>
          <button type="button" className="od-close" onClick={onClose}>
            Close
          </button>
        </div>
        <div className="od-tabs" role="tablist" aria-label="Review sections">
          {tabs.map(([id, label]) => (
            <button key={id} type="button" role="tab" aria-selected={tab === id} data-testid={`tab-${id}`} onClick={() => setTab(id)}>
              {label}
            </button>
          ))}
        </div>
        <div className="od-drawer-body" role="tabpanel">
          {tab === 'overview' ? <OverviewPanel submission={submission} /> : null}
          {tab === 'media' ? <CallMedia submission={submission} /> : null}
          {tab === 'scope' ? (
            <div className="od-scope">
              <div>
                <h3>Submitted issue</h3>
                <blockquote>{submission.overview?.problemSummary || cleanNarrative(submission.summary || submission.issue)}</blockquote>
              </div>
              <div>
                <h3>Equipment</h3>
                <p>{submission.equipment}</p>
              </div>
              <div>
                <h3>AI diagnostic scope</h3>
                <ol>
                  {submission.scope.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
              </div>
            </div>
          ) : null}
          {tab === 'estimate' ? (
            <Estimate
              submission={submission}
              lines={lines}
              note={note}
              onLines={setLines}
              onNote={setNote}
              onApprove={() => {
                const saved = approveSubmission(submission.id, lines, note, submission)
                if (saved) onApproved(saved)
              }}
              onHold={() => {
                const saved = holdSubmission(submission.id, lines, note, submission)
                if (saved) onHeld(saved)
              }}
            />
          ) : null}
        </div>
      </aside>
    </>
  )
}

function Estimate({ submission, lines, note, onLines, onNote, onApprove, onHold }) {
  const total = lines.reduce((sum, line) => sum + (Number(line.price) || 0), 0)
  const approved = submission.status === 'approved'
  return (
    <div data-testid="estimate-panel">
      <p className="od-hint">Free Estimate pending owner approval. Edit a line price or the note, then send the official quote.</p>
      <div className="od-lines">
        {lines.map((line) => (
          <label key={line.id} className="od-line">
            <span>
              {line.label}
              <small>{line.detail}</small>
            </span>
            <input
              aria-label={`${line.label} price`}
              inputMode="numeric"
              value={line.price}
              disabled={approved}
              onChange={(event) => {
                const digits = event.target.value.replace(/[^\d]/g, '').slice(0, 6)
                const price = digits === '' ? 0 : Number(digits)
                onLines((current) => current.map((item) => (item.id === line.id ? { ...item, price } : item)))
              }}
            />
          </label>
        ))}
      </div>
      <div className="od-total">
        <span>
          Itemized total
          <span>Free Estimate pending owner approval</span>
        </span>
        <b data-testid="drawer-total">{money(total)}</b>
      </div>
      <label className="od-note">
        <span className="od-hint">Note</span>
        <textarea value={note} maxLength={800} disabled={approved} onChange={(event) => onNote(event.target.value)} />
      </label>
      {approved ? (
        <p className="od-sent">Approved and sent {whenLabel(submission.approvedAt)}.</p>
      ) : (
        <div className="od-actions">
          <button type="button" className="od-approve" data-testid="approve-send" onClick={onApprove}>
            Approve & Send Quote
          </button>
          <button type="button" className="od-hold" data-testid="hold-needs-info" onClick={onHold}>
            Hold / Needs Info
          </button>
        </div>
      )}
    </div>
  )
}
