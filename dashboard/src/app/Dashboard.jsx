import { useEffect, useState } from 'react'
import Icon from '../components/Icon'
import { CountUp, Dropdown, Popover } from '../components/ui'
import { useApp } from '../lib/store'
import { monthOf } from '../lib/format'
import { useCrm } from './store'
import { AppMark, Flag, Postcard, SlackMark } from './Marks'
import { DealsChart, Gauge, MeetingGrid } from './Widgets'
import { ActiveProjects, ActivityFeed, QuotePipeline } from './Insights'
import SalesOverview from './Overview'
import CommandCenter from './Board'
import { COUNTRIES, DEALS } from './data'

const RANGES = [
  { key: 7, label: 'Last 7 months' },
  { key: 5, label: 'Last 5 months' },
  { key: 3, label: 'Last 3 months' },
]
const METRICS = [
  { key: 'deals', label: 'Deals' },
  { key: 'revenue', label: 'Revenue' },
]
const MORE_APPS = ['Zoom', 'Notion', 'Gmail', 'Figma']

/* ---------------- Integrations ---------------- */
const TARGET_S = 300
const CHANNELS = [
  { id: 'whatsapp', name: 'WhatsApp', k: 0.72 },
  { id: 'slack', name: 'Slack', k: 0.9 },
  { id: 'telegram', name: 'Telegram', k: 1.08 },
  { id: 'discord', name: 'Discord', k: 1.34 },
]

/** Average reply time per channel, against the 300 s target, so “Fast / Slow” has context. */
function ChannelSpeeds({ ms }) {
  const rows = CHANNELS.map((c) => ({ ...c, s: Math.round(ms * c.k) }))
  const max = Math.max(600, ...rows.map((r) => r.s))
  return (
    <div className="fx-chan rv" style={{ '--i': 3 }}>
      <span className="fx-chan-head">
        By channel
        <em>target &lt; {TARGET_S}s</em>
      </span>
      <ul>
        {rows.map((r, i) => (
          <li key={r.id} className={r.s <= TARGET_S ? 'ok' : ''} style={{ '--r': i }}>
            <span>{r.name}</span>
            <span className="fx-chan-track">
              <i style={{ width: `${(r.s / max) * 100}%` }} />
              <em style={{ left: `${(TARGET_S / max) * 100}%` }} aria-hidden="true" />
            </span>
            <b>{r.s}s</b>
          </li>
        ))}
      </ul>
    </div>
  )
}
function Integrations({ lead }) {
  const { toast } = useApp()
  const { apps, setApps, slack, setSlack } = useCrm()
  const [ms, setMs] = useState(368)
  const [add, setAdd] = useState(false)

  // the response time is "live" — it drifts every few seconds
  useEffect(() => {
    const t = window.setInterval(() => setMs(Math.round(300 + Math.random() * 150)), 3600)
    return () => window.clearInterval(t)
  }, [])
  const fast = ms < 400

  const open = (a) => {
    setApps((list) => list.map((x) => (x.id === a.id ? { ...x, count: 0 } : x)))
    toast(`Opened ${a.name}`, a.count ? `${a.count} messages marked as read` : 'You’re all caught up', { icon: 'chat' })
  }

  return (
    <section className="card fx-card fx-integrations" style={{ '--d': '0ms' }}>
      <header className="fx-card-head">
        <h2 className="fx-title rv" style={{ '--i': 0 }}>
          Integrations Tools
        </h2>
        <div className="anchor rv" style={{ '--i': 1 }}>
          <button type="button" className={`fx-round soft ${add ? 'on' : ''}`} onClick={() => setAdd((o) => !o)} aria-label="Add integration">
            <Icon name="plus" size={20} />
          </button>
          <Popover open={add} onClose={() => setAdd(false)} className="drop-pop">
            {MORE_APPS.map((n, i) => (
              <button
                key={n}
                type="button"
                className="drop-opt"
                style={{ '--i': i }}
                onClick={() => {
                  setAdd(false)
                  toast(`${n} connected`, 'New messages will show up here.', { icon: 'plus' })
                }}
              >
                Connect {n}
                <Icon name="plusCircle" size={16} />
              </button>
            ))}
          </Popover>
        </div>
      </header>

      <div className="fx-int-body">
        <div className="fx-resp">
          <span className="fx-label rv" style={{ '--i': 1 }}>
            Avg Response Time:
          </span>
          <div className="fx-resp-val rv" style={{ '--i': 2 }}>
            <CountUp value={ms} delay={lead + 200} duration={900} />
            <span className={`fx-speed ${fast ? '' : 'slow'}`}>
              <Icon name="thumbsUp" size={14} stroke={2} />
              {fast ? 'Fast' : 'Slow'}
            </span>
          </div>
          <small className="rv" style={{ '--i': 3 }}>
            Second
          </small>
        </div>
        <ChannelSpeeds ms={ms} />
        <Gauge pct={(560 - ms) / 300} />
      </div>

      <div className="fx-apps">
        {apps.map((a, i) => (
          <button key={a.id} type="button" className="fx-app" style={{ '--k': i }} onClick={() => open(a)} aria-label={`${a.name}, ${a.count} unread`}>
            <AppMark id={a.id} size={30} />
            {a.count ? <b key={a.count}>{a.count}</b> : null}
          </button>
        ))}
        <button
          type="button"
          className="fx-slack-pill"
          style={{ '--k': 3 }}
          onClick={() => {
            toast('Opened Slack', slack ? `${slack} messages marked as read` : 'You’re all caught up', { icon: 'chat' })
            setSlack(0)
          }}
        >
          <SlackMark size={38} />
          <span>
            <strong>Slack Application</strong>
            <small>
              {slack ? <b>{slack}</b> : null}
              {slack ? 'New message' : 'All caught up'}
            </small>
          </span>
          <i className="fx-mini-arrow">
            <Icon name="arrowUpRight" size={14} stroke={1.8} />
          </i>
        </button>
      </div>
    </section>
  )
}

/* ---------------- Meeting notes stack ---------------- */
function NotesStack() {
  const { toast } = useApp()
  const { notes, setNotes, openFx, go } = useCrm()
  const [idx, setIdx] = useState(0)
  const [menu, setMenu] = useState(false)
  const note = notes[idx % Math.max(1, notes.length)]

  return (
    <section className="card fx-card fx-notes" style={{ '--d': '180ms' }}>
      <header className="fx-card-head">
        <h2 className="fx-title rv" style={{ '--i': 0 }}>
          Meeting Notes
        </h2>
        <button type="button" className="fx-round soft rv" style={{ '--i': 1 }} onClick={() => openFx('note')} aria-label="New note">
          <Icon name="plus" size={20} />
        </button>
      </header>
      {note ? (
        <div className="fx-stack">
          <span className="fx-stack-tab" />
          <span className="fx-stack-back" />
          <div className="fx-note" key={note.id} onClick={() => setIdx((i) => (i + 1) % notes.length)} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && setIdx((i) => (i + 1) % notes.length)} title="Next note">
            <div className="fx-note-top">
              <span className="fx-chip">
                <Icon name="clock" size={13} />
                {note.ago}
              </span>
              <div className="anchor">
                <button
                  type="button"
                  className="fx-dots"
                  onClick={(e) => {
                    e.stopPropagation()
                    setMenu((m) => !m)
                  }}
                  aria-label="Note options"
                >
                  <Icon name="dotsH" size={18} stroke={2.4} />
                </button>
                <Popover open={menu} onClose={() => setMenu(false)} className="drop-pop">
                  <button
                    type="button"
                    className="drop-opt"
                    onClick={(e) => {
                      e.stopPropagation()
                      setMenu(false)
                      go('notes')
                    }}
                  >
                    Open all notes <Icon name="arrowRight" size={15} />
                  </button>
                  <button
                    type="button"
                    className="drop-opt"
                    style={{ '--i': 1 }}
                    onClick={(e) => {
                      e.stopPropagation()
                      setMenu(false)
                      setNotes((list) => list.filter((n) => n.id !== note.id))
                      setIdx(0)
                      toast('Note deleted', note.title, { icon: 'trash' })
                    }}
                  >
                    Delete <Icon name="trash" size={15} />
                  </button>
                </Popover>
              </div>
            </div>
            <strong>{note.title}</strong>
            <span className="fx-proj">
              <i />
              {note.project}
            </span>
          </div>
        </div>
      ) : (
        <button type="button" className="fx-note-empty" onClick={() => openFx('note')}>
          <Icon name="plus" size={18} /> Write your first note
        </button>
      )}
    </section>
  )
}

/* ---------------- Clients by country ---------------- */
function Countries({ lead }) {
  const { go } = useCrm()
  const [i, setI] = useState(0)
  const c = COUNTRIES[i]
  return (
    <section className="card fx-card fx-country" style={{ '--d': '270ms' }}>
      <svg className="fx-map" viewBox="0 0 300 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <g fill="none" stroke="currentColor" strokeLinecap="round">
          <path d="M-10 60 Q80 40 140 90 T310 70" strokeWidth="9" />
          <path d="M-10 190 Q60 160 120 200 T310 180" strokeWidth="7" />
          <path d="M70 -10 Q90 120 60 310" strokeWidth="6" />
          <path d="M210 -10 Q190 140 240 310" strokeWidth="8" />
          <path d="M-10 120 L310 140M-10 250 L310 230M130 -10 L150 310" strokeWidth="2.5" />
          <path d="M20 20h40v30H20zM230 200h50v40h-50zM160 240h40v30h-40zM100 120h30v40h-30z" strokeWidth="2" />
        </g>
      </svg>
      <header className="fx-card-head">
        <h2 className="fx-title rv" style={{ '--i': 0 }}>
          Most Clients by Country
        </h2>
        <button type="button" className="fx-round ghost rv" style={{ '--i': 1 }} onClick={() => go('clients')} aria-label="Open clients">
          <Icon name="arrowUpRight" size={20} />
        </button>
      </header>
      <div className="fx-pin" key={c.code}>
        <Flag code={c.code} size={46} />
        <i />
      </div>
      <div className="fx-country-pill rv" style={{ '--i': 3 }}>
        <span className="fx-postcard-wrap" key={c.code}>
          <Postcard sky={c.sky} size={70} />
        </span>
        <strong>
          <CountUp value={c.clients} delay={lead + 300} duration={900} />
        </strong>
        <small>{c.name}</small>
        <button type="button" className="fx-dark-arrow" onClick={() => setI((x) => (x + 1) % COUNTRIES.length)} aria-label="Next country">
          <Icon name="arrowUpRight" size={16} stroke={1.8} />
        </button>
      </div>
    </section>
  )
}

/* ---------------- Page ---------------- */
export default function FxDashboard() {
  const { booting, toast } = useApp()
  const { openFx, go } = useCrm()
  const [metric, setMetric] = useState('deals')
  const [range, setRange] = useState(7)
  const [shift, setShift] = useState(0)
  const lead = booting ? 1500 : 250
  const data = DEALS[metric]

  const exportCsv = () => {
    const rows = [['Month', data.label], ...data.months.slice(-range).map((r) => [r.m, r.v])]
    const blob = new Blob([rows.map((r) => r.join(',')).join('\n')], { type: 'text/csv' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `jet-${metric}.csv`
    a.click()
    URL.revokeObjectURL(a.href)
    toast('Export ready', `jet-${metric}.csv downloaded`, { icon: 'share' })
  }

  return (
    <div className="fx-dash">
      {/* CRM command centre: target, team, pipeline, leads, follow-ups, next up, top deal + calendar, closing soon, updates */}
      <CommandCenter lead={lead} />

      {/* CRM: one filter row scoping KPIs, charts, funnel, leaderboard, deals, tasks */}
      <SalesOverview lead={lead} />

      <div className="crm-head workspace-head">
        <div className="rv" style={{ '--i': 0 }}>
          <h2 className="crm-h">Workspace</h2>
          <small className="fx-muted">Channels, quotes, notes, projects and the team’s schedule</small>
        </div>
      </div>
      <div className="fx-grid">
        <Integrations lead={lead} />

        <section className="card fx-card fx-quotes" style={{ '--d': '90ms' }}>
          <header className="fx-card-head">
            <h2 className="fx-title rv" style={{ '--i': 0 }}>
              Manage Quotes
            </h2>
            <button type="button" className="fx-round glass rv" style={{ '--i': 1 }} onClick={() => go('quotes')} aria-label="Open quotes">
              <Icon name="arrowUpRight" size={20} />
            </button>
          </header>
          <button type="button" className="fx-create rv" style={{ '--i': 2 }} onClick={() => openFx('quote')}>
            <Icon name="plusCircle" size={20} />
            Create New
          </button>
          <div className="fx-quotes-foot rv" style={{ '--i': 3 }}>
            <strong>
              <CountUp value={127} delay={lead + 250} />
            </strong>
            <small>
              Average in
              <br />a month
            </small>
          </div>
        </section>

        <NotesStack />
        <Countries lead={lead} />

        <section className="card fx-card fx-deals-card" style={{ '--d': '200ms' }}>
          <header className="fx-card-head">
            <div className="fx-title-row rv" style={{ '--i': 0 }}>
              <h2 className="fx-title">{data.label}</h2>
              <Dropdown value={metric} options={METRICS} onChange={setMetric} label="Metric" chevron />
            </div>
            <div className="fx-head-actions rv" style={{ '--i': 1 }}>
              <Dropdown value={range} options={RANGES} onChange={setRange} label="Range" />
              <button type="button" className="fx-round soft" onClick={exportCsv} aria-label="Export CSV" title="Export CSV">
                <Icon name="share" size={20} />
              </button>
            </div>
          </header>
          <DealsChart data={data} months={range} />
        </section>

        <section className="card fx-card fx-meetings" style={{ '--d': '280ms' }}>
          <header className="fx-card-head">
            <h2 className="fx-title rv" style={{ '--i': 0 }}>
              Meeting Schedule
            </h2>
            <div className="fx-head-actions rv" style={{ '--i': 1 }}>
              <span className="fx-month">{monthOf(shift)}</span>
              <button type="button" className="fx-round soft" onClick={() => openFx('meeting', { day: 0, slot: 's8' })} aria-label="New meeting">
                <Icon name="plus" size={20} />
              </button>
            </div>
          </header>
          <MeetingGrid shift={shift} setShift={setShift} />
        </section>

        {/* ---------------- v29: insights row ---------------- */}
        <ActiveProjects lead={lead} />
        <QuotePipeline lead={lead} />
        <ActivityFeed />
      </div>
    </div>
  )
}
