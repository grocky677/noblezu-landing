import { useEffect, useState } from 'react'
import Icon from '../components/Icon'
import { CountUp } from '../components/ui'
import { shortDate, usd } from '../lib/format'
import { useNow } from '../lib/clock'
import { useCrm } from './store'
import { Face } from './Marks'
import { LIVE_ACTIVITY, TEAM } from './data'

/* ------------------------------------------------------------------
   v29 — the insights row under the original Jet dashboard:
   Active projects, the quote pipeline and a live team activity feed.
   ------------------------------------------------------------------ */

/* ---------------- Active projects ---------------- */
export function ActiveProjects({ lead }) {
  const { projects, bumpProject, go } = useCrm()
  const open = projects.filter((p) => p.status !== 'done')
  const list = [...open].sort((a, b) => a.due.localeCompare(b.due)).slice(0, 4)

  return (
    <section className="card fx-card fx-active" style={{ '--d': '340ms' }}>
      <header className="fx-card-head">
        <div>
          <h2 className="fx-title rv" style={{ '--i': 0 }}>
            Active Projects
          </h2>
          <small className="fx-muted rv" style={{ '--i': 1 }}>
            {open.length} in flight · tap a row to log +10%
          </small>
        </div>
        <button type="button" className="fx-round soft rv" style={{ '--i': 1 }} onClick={() => go('project')} aria-label="Open projects">
          <Icon name="arrowUpRight" size={20} />
        </button>
      </header>

      <div className="fx-active-list">
        {list.map((p, i) => (
          <button key={p.id} type="button" className="fx-active-row" style={{ '--r': i }} onClick={() => bumpProject(p)} title="Log +10% progress">
            <span className="fx-active-name">
              <strong>{p.name}</strong>
              <small>
                {p.client} · due {shortDate(p.due)}
              </small>
            </span>
            <span className="fx-track">
              <i style={{ width: `${p.progress}%`, '--delay': `${lead + 320 + i * 90}ms` }} />
            </span>
            <b className="fx-active-pct">
              <CountUp value={p.progress} format={(n) => `${Math.round(n)}%`} delay={lead + 260 + i * 90} duration={1000} />
            </b>
            <span className="fx-faces">
              {p.team.slice(0, 3).map((id) => (
                <Face key={id} id={id} size={32} />
              ))}
              {p.team.length > 3 ? <b>+{p.team.length - 3}</b> : null}
            </span>
          </button>
        ))}
        {list.length === 0 ? <p className="fx-muted">Every project is delivered 🎉</p> : null}
      </div>
    </section>
  )
}

/* ---------------- Quote pipeline ---------------- */
const PIPE = [
  { key: 'accepted', label: 'Won', tone: 'green' },
  { key: 'sent', label: 'Sent', tone: 'orange' },
  { key: 'draft', label: 'Draft', tone: 'grey' },
  { key: 'declined', label: 'Declined', tone: 'red' },
]

export function QuotePipeline({ lead }) {
  const { quotes, openFx, go } = useCrm()
  const [hot, setHot] = useState(null)
  const rows = PIPE.map((s) => {
    const items = quotes.filter((q) => q.status === s.key)
    return { ...s, count: items.length, amount: items.reduce((a, q) => a + q.amount, 0) }
  })
  const total = rows.reduce((a, s) => a + s.amount, 0)
  const won = rows[0].count
  const lost = rows[3].count
  const winRate = won + lost ? Math.round((won / (won + lost)) * 100) : 0
  const dim = (k) => (hot && hot !== k ? 'dim' : '')

  return (
    <section className="card fx-card fx-pipeline" style={{ '--d': '400ms' }}>
      <header className="fx-card-head">
        <h2 className="fx-title rv" style={{ '--i': 0 }}>
          Quote Pipeline
        </h2>
        <div className="fx-head-actions rv" style={{ '--i': 1 }}>
          <span className="fx-pill green">Win rate {winRate}%</span>
          <button type="button" className="fx-round soft" onClick={() => openFx('quote')} aria-label="New quote">
            <Icon name="plus" size={20} />
          </button>
        </div>
      </header>

      <div className="fx-pipe-total rv" style={{ '--i': 2 }}>
        <strong>
          <CountUp value={total} format={usd} delay={lead + 250} duration={1400} />
        </strong>
        <small>
          across {quotes.length} quotes · {usd(rows[0].amount + rows[1].amount)} won or waiting
        </small>
      </div>

      <div className="fx-pipe-bar" onMouseLeave={() => setHot(null)}>
        {rows
          .filter((s) => s.amount > 0)
          .map((s) => (
            <span key={s.key} className={`fx-pipe-seg ${s.tone} ${dim(s.key)}`} style={{ flexGrow: s.amount }} onMouseEnter={() => setHot(s.key)}>
              <em>{Math.round((s.amount / total) * 100)}%</em>
            </span>
          ))}
      </div>

      <div className="fx-pipe-legend">
        {rows.map((s, i) => (
          <button
            key={s.key}
            type="button"
            className={`fx-pipe-item ${dim(s.key)}`}
            style={{ '--r': i }}
            onMouseEnter={() => setHot(s.key)}
            onMouseLeave={() => setHot(null)}
            onFocus={() => setHot(s.key)}
            onBlur={() => setHot(null)}
            onClick={() => go('quotes')}
          >
            <i className={`fx-pipe-dot ${s.tone}`} />
            <span>
              {s.label}
              <small>
                {s.count} quote{s.count === 1 ? '' : 's'}
              </small>
            </span>
            <b>{usd(s.amount)}</b>
          </button>
        ))}
      </div>
    </section>
  )
}

/* ---------------- Team activity (live) ---------------- */
const ago = (ms) => {
  const m = Math.floor(ms / 60000)
  if (m < 1) return 'Just now'
  if (m < 60) return `${m}m`
  return `${Math.floor(m / 60)}h`
}

export function ActivityFeed() {
  const { activity } = useCrm()
  const now = useNow(true, 20000)
  const [live, setLive] = useState([])

  // a teammate does something every few seconds while the dashboard is open. Kept in this
  // card's own state, so the demo feed never re-renders the rest of the app.
  useEffect(() => {
    let n = 0
    const t = window.setInterval(() => {
      const entry = LIVE_ACTIVITY[n % LIVE_ACTIVITY.length]
      setLive((list) => [{ id: `live-${n}`, at: Date.now(), ...entry }, ...list].slice(0, 10))
      n += 1
    }, 16000)
    return () => window.clearInterval(t)
  }, [])
  const feed = [...live, ...activity].sort((a, b) => (b.at ?? 0) - (a.at ?? 0))

  return (
    <section className="card fx-card fx-activity" style={{ '--d': '460ms' }}>
      <header className="fx-card-head">
        <h2 className="fx-title rv" style={{ '--i': 0 }}>
          Team Activity
        </h2>
        <span className="fx-live rv" style={{ '--i': 1 }}>
          <i />
          Live
        </span>
      </header>
      <ol className="fx-feed">
        {feed.slice(0, 5).map((a, i) => (
          <li key={a.id} className="fx-feed-row" style={{ '--r': i }}>
            <span className="fx-feed-face">
              <Face id={a.who} size={40} />
              <i className={`fx-feed-ic ${a.tone ?? ''}`}>
                <Icon name={a.icon} size={11} stroke={2.6} />
              </i>
            </span>
            <p>
              <b>{a.who === 'me' ? 'You' : TEAM[a.who]?.name.split(' ')[0]}</b> {a.text}
            </p>
            <em>{a.at ? ago(now - a.at) : a.ago}</em>
          </li>
        ))}
      </ol>
    </section>
  )
}
