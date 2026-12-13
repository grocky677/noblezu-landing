import { useCrm } from '../store'
import { OWNER, timeGreeting } from '../ownerData'
import { QuoteCard, Tag } from './bits'

const TONE = {
  'En route': 'live',
  Scheduled: 'sent',
  Booked: 'booked',
  Done: 'booked',
  'Needs review': 'wait',
  Live: 'live',
  Complete: 'booked',
}

export default function Overview() {
  const { go, quotes, calls, walkthroughs, bookings, approvedNow } = useCrm()
  const pending = quotes.filter((quote) => quote.status === 'pending')
  const waiting = quotes.filter((quote) => quote.status === 'pending' || approvedNow.has(quote.id))
  const callsToday = calls.filter((call) => call.day === 0).length
  const todayJobs = bookings.filter((job) => job.day === 0).slice().sort((a, b) => a.sort - b.sort)
  const recentWalks = walkthroughs.slice(0, 3)
  const kpis = [
    { label: "Today's Calls", value: callsToday, note: 'Answered by Jet', to: 'calls' },
    { label: 'Video Walkthroughs', value: walkthroughs.length, note: 'Camera inspections', to: 'walkthroughs' },
    { label: 'Pending Approvals', value: pending.length, note: 'Need your OK', to: 'quotes' },
    { label: 'Booked Jobs', value: todayJobs.length, note: 'On today’s schedule', to: 'calendar' },
  ]

  return (
    <div className="owner-page">
      <header className="owner-hero">
        <h1>
          {timeGreeting()}, {OWNER.name}
        </h1>
        <p>What came in today, and what is waiting on your approval.</p>
      </header>

      <section className="owner-kpis" aria-label="Today">
        {kpis.map((kpi) => (
          <button key={kpi.label} type="button" className="card owner-kpi" onClick={() => go(kpi.to)}>
            <span>{kpi.label}</span>
            <strong>{kpi.value}</strong>
            <small>{kpi.note}</small>
          </button>
        ))}
      </section>

      <div className="owner-board">
        <section className="card owner-panel">
          <header className="owner-panel-head">
            <h2>Quotes Waiting for Approval</h2>
            <span>{pending.length}</span>
          </header>
          <div className="owner-stack">
            {waiting.map((quote) => (
              <QuoteCard key={quote.id} quote={quote} compact />
            ))}
            {!waiting.length ? <p className="owner-quiet">Nothing is waiting on you.</p> : null}
          </div>
        </section>

        <section className="card owner-panel">
          <header className="owner-panel-head">
            <h2>Today’s Schedule</h2>
            <button type="button" className="owner-textlink" onClick={() => go('calendar')}>
              Calendar
            </button>
          </header>
          <ul className="owner-agenda-list">
            {todayJobs.map((job) => (
              <li key={job.id}>
                <time>{job.time}</time>
                <div>
                  <strong>{job.homeowner}</strong>
                  <p>
                    {job.trade} · {job.service}
                  </p>
                </div>
                <Tag tone={TONE[job.status] || ''}>{job.status}</Tag>
              </li>
            ))}
          </ul>
        </section>

        <section className="card owner-panel owner-span">
          <header className="owner-panel-head">
            <h2>Recent Video Walkthroughs</h2>
            <button type="button" className="owner-textlink" onClick={() => go('walkthroughs')}>
              All walkthroughs
            </button>
          </header>
          <ul className="owner-walk-list">
            {recentWalks.map((walk) => (
              <li key={walk.id}>
                <button type="button" className="owner-linkrow" onClick={() => go('walkthroughs', { id: walk.id })}>
                  <span className="owner-linkrow-copy">
                    <strong>{walk.homeowner}</strong>
                    <em>{walk.equipment}</em>
                    <p>{walk.notes}</p>
                  </span>
                  <span className="owner-linkrow-meta">
                    {walk.status === 'Live' ? <i className="owner-live" aria-hidden="true" /> : null}
                    <Tag tone={TONE[walk.status] || ''}>{walk.status}</Tag>
                    <small>{walk.duration}</small>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  )
}
