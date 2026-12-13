import { useEffect, useMemo, useRef, useState } from 'react'
import Icon from '../components/Icon'
import { CountUp, Dropdown } from '../components/ui'
import { useApp } from '../lib/store'
import { useFlip } from '../lib/motion'
import { burstFrom } from '../lib/burst'
import { usd } from '../lib/format'
import { money } from '../lib/numbers'
import { useCrm } from './store'
import { Face, Flag } from './Marks'
import { Gauge } from './Widgets'
import { TEAM } from './data'
import { OPEN_STAGES, TASK_TYPES, computeMetrics, dayLabel, firstName, isOpen, stageIndex, stageOf, taskTypeOf } from './crm'

/* ------------------------------------------------------------------
   The CRM command centre at the top of the dashboard, in Jet's own
   design language: white cards, hatched tracks, the coral gradient
   card, the half-ring gauge and the dark card. Every card reads the
   live deals, leads, tasks and meetings from useCrm().

   Selection states (day, range, tab) are plain CSS classes on the
   chosen button — nothing is measured, so they line up everywhere.
   Styles: src/styles/board.css (classes start cc-).
   ------------------------------------------------------------------ */

const sum = (xs) => xs.reduce((a, v) => a + v, 0)

/* ---------------- Quarter target ---------------- */
function TargetCard({ lead }) {
  const { deals, members, openFx, go } = useCrm()
  const q = useMemo(() => computeMetrics(deals, 3, 'all'), [deals])
  const pct = q.totalTarget ? Math.round((q.totalRevenue / q.totalTarget) * 100) : 0
  const soon = deals.filter((d) => isOpen(d) && d.expected <= 30)
  const team = [{ id: 'me', online: true }, ...members]
  const online = team.filter((m) => m.online)
  const winRate = q.kpis.find((k) => k.key === 'winrate')?.value ?? 0
  const scaleMax = Math.max(q.totalTarget, q.totalRevenue) * 1.08

  return (
    <section className="card fx-card cc-hero" style={{ '--d': '0ms' }}>
      <header className="cc-hero-head">
        <div className="rv" style={{ '--i': 0 }}>
          <span className="cc-eyebrow">Quarter target · last 90 days</span>
          <h2 className="cc-hero-title">
            Close the quarter <em>stronger</em>
          </h2>
        </div>
        <div className="cc-hero-actions rv" style={{ '--i': 1 }}>
          <button type="button" className="cc-team-stack" onClick={() => go('profile')} aria-label={`${online.length} reps online`}>
            <span className="fx-faces">
              {online.slice(0, 4).map((m) => (
                <Face key={m.id} id={m.id} size={36} />
              ))}
            </span>
            <small>
              <i />
              {online.length} online
            </small>
          </button>
          <button
            type="button"
            className="btn solid lg"
            onClick={(e) => {
              burstFrom(e, { count: 18 })
              openFx('deal')
            }}
          >
            <Icon name="plus" size={18} />
            New deal
          </button>
        </div>
      </header>

      <div className="cc-hero-body">
        <div className="cc-hero-num rv" style={{ '--i': 2 }}>
          <strong>
            <CountUp value={q.totalRevenue} format={money} delay={lead + 200} duration={1400} />
          </strong>
          <span className={`cc-badge ${pct >= 100 ? 'up' : 'down'}`}>
            <Icon name={pct >= 100 ? 'arrowUp' : 'arrowDown'} size={12} stroke={2.4} />
            {pct}% of target
          </span>
        </div>
        <div className="cc-target rv" style={{ '--i': 3 }} role="img" aria-label={`${usd(q.totalRevenue)} won of a ${usd(q.totalTarget)} target`}>
          <span className="cc-target-track">
            <i style={{ width: `${(q.totalRevenue / scaleMax) * 100}%`, '--delay': `${lead + 400}ms` }} />
            <em style={{ left: `${(q.totalTarget / scaleMax) * 100}%` }}>
              <b>Target {money(q.totalTarget)}</b>
            </em>
          </span>
        </div>
      </div>

      <div className="cc-hero-stats">
        {[
          { icon: 'clock', label: 'Closing in 30 days', value: money(sum(soon.map((d) => d.value))), sub: `${soon.length} deals`, to: 'pipeline' },
          { icon: 'trend', label: 'Weighted forecast', value: money(q.weighted), sub: `${q.openCount} open deals`, to: 'pipeline' },
          { icon: 'target', label: 'Win rate', value: `${winRate}%`, sub: 'won vs closed', to: 'pipeline' },
        ].map((s, i) => (
          <button key={s.label} type="button" className="cc-stat rv" style={{ '--i': 4 + i }} onClick={() => go(s.to)}>
            <span className="cc-stat-ic">
              <Icon name={s.icon} size={18} />
            </span>
            <span>
              <small>{s.label}</small>
              <b>{s.value}</b>
              <em>{s.sub}</em>
            </span>
          </button>
        ))}
      </div>
    </section>
  )
}

/* ---------------- Today: the week, and the agenda for the chosen day ---------------- */
const SLOT_TIME = { s8: '8:00 AM', s12: '12:00 PM', s17: '5:00 PM' }
const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const RING = 'M22 4a18 18 0 1 1 0 36a18 18 0 1 1 0-36' // a full circle starting at 12 o'clock, clockwise

function TodayCard({ lead }) {
  const { tasks, meetings, toggleTask, openFx, go } = useCrm()
  const { toast } = useApp()
  const todayIdx = (new Date().getDay() + 6) % 7 // Monday = 0
  const [day, setDay] = useState(0) // offset from today
  const days = WEEK.map((label, i) => {
    const offset = i - todayIdx
    const d = new Date()
    d.setDate(d.getDate() + offset)
    const n = meetings.filter((m) => m.day === offset).length + tasks.filter((t) => !t.done && t.due === offset).length
    return { label, offset, date: d.getDate(), n: Math.min(3, n) }
  })
  const items = [
    ...(day === 0 ? tasks.filter((t) => !t.done && t.due < 0) : []),
    ...tasks.filter((t) => !t.done && t.due === day),
  ]
    .sort((a, b) => a.due - b.due)
    .map((t) => ({ id: t.id, task: t, title: t.title, sub: t.company, when: t.due < 0 ? `${-t.due}d overdue` : taskTypeOf(t.type).label, icon: taskTypeOf(t.type).icon }))
  const meets = meetings
    .filter((m) => m.day === day)
    .map((m) => ({ id: m.id, title: m.title, sub: m.project, when: m.time ?? SLOT_TIME[m.slot], icon: 'video', meeting: m }))
  const list = [...meets, ...items]
  const chosen = new Date()
  chosen.setDate(chosen.getDate() + day)

  // this week (Mon–Sun) by type: each ring fills with what's done out of what's planned
  const inWeek = (offset) => offset >= -todayIdx && offset <= 6 - todayIdx
  const load = TASK_TYPES.map((tt) => {
    const ts = tasks.filter((t) => t.type === tt.key && inWeek(t.due))
    const ms = tt.key === 'meeting' ? meetings.filter((m) => inWeek(m.day)) : []
    return { ...tt, total: ts.length + ms.length, done: ts.filter((t) => t.done).length + ms.filter((m) => m.day < 0).length }
  })
  const weekDone = sum(load.map((r) => r.done))
  const weekTotal = sum(load.map((r) => r.total))
  // and where the open work sits in time
  const open = tasks.filter((t) => !t.done)
  const overdue = open.filter((t) => t.due < 0).length
  const dueToday = open.filter((t) => t.due === 0).length + meetings.filter((m) => m.day === 0).length
  const nextWeek = open.filter((t) => t.due > 0 && t.due <= 7).length + meetings.filter((m) => m.day > 0 && m.day <= 7).length

  return (
    <section className="card fx-card cc-today" style={{ '--d': '60ms' }}>
      <header className="fx-card-head rv" style={{ '--i': 0 }}>
        <div>
          <h2 className="fx-title">{day === 0 ? 'Today' : dayLabel(day)}</h2>
          <small className="fx-muted">{chosen.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</small>
        </div>
        <button type="button" className="fx-round soft" onClick={() => openFx('task')} aria-label="New task">
          <Icon name="plus" size={20} />
        </button>
      </header>

      <div className="cc-week rv" style={{ '--i': 1 }} role="tablist" aria-label="Day">
        {days.map((d) => (
          <button
            key={d.label}
            type="button"
            role="tab"
            aria-selected={day === d.offset}
            className={`cc-day ${day === d.offset ? 'on' : ''} ${d.offset === 0 ? 'today' : ''}`}
            onClick={() => setDay(d.offset)}
          >
            <small>{d.label}</small>
            <b>{d.date}</b>
            <span className="cc-dots" aria-hidden="true">
              {Array.from({ length: d.n }, (_, k) => (
                <i key={k} />
              ))}
            </span>
          </button>
        ))}
      </div>

      <ul className="cc-agenda" key={day}>
        {list.map((r, i) => (
          <li key={r.id} className={`cc-agenda-row ${r.task && r.task.due < 0 ? 'late' : ''}`} style={{ '--r': i }}>
            <span className="cc-agenda-ic">
              <Icon name={r.icon} size={16} />
            </span>
            <span className="cc-agenda-body">
              <strong>{r.title}</strong>
              <small>
                {r.when} · {r.sub}
              </small>
            </span>
            {r.task ? (
              <button type="button" className="cc-check" onClick={() => toggleTask(r.task)} aria-label={`Complete “${r.task.title}”`}>
                <Icon name="check" size={14} stroke={2.6} />
              </button>
            ) : (
              <button type="button" className="btn tiny" onClick={() => toast('Joining Google Meet', `${r.title} · ${r.sub}`, { icon: 'video' })}>
                Join
              </button>
            )}
          </li>
        ))}
        {list.length === 0 ? (
          <li className="cc-empty">
            <Icon name="check" size={18} />
            Nothing planned — enjoy the space.
          </li>
        ) : null}
      </ul>

      <div className="cc-load rv" style={{ '--i': 2 }}>
        <div className="cc-load-head">
          <strong>This week</strong>
          <small>
            {weekDone} of {weekTotal} done
          </small>
          <button type="button" className="crm-more" onClick={() => go('tasks')}>
            All tasks <Icon name="arrowRight" size={14} />
          </button>
        </div>
        <ul className="cc-rings">
          {load.map((r, i) => {
            const pct = r.total ? (r.done / r.total) * 100 : 0
            return (
              <li key={r.key}>
                <button type="button" onClick={() => go(r.key === 'meeting' ? 'meetings' : 'tasks')} aria-label={`${r.label}s this week: ${r.done} of ${r.total} done`}>
                  <span className="cc-ring">
                    <svg viewBox="0 0 44 44" aria-hidden="true">
                      <path className="cc-ring-track" d={RING} />
                      {pct > 0 ? <path className="cc-ring-arc" d={RING} pathLength="100" style={{ strokeDasharray: `${pct} 100`, '--delay': `${lead + 520 + i * 110}ms` }} /> : null}
                    </svg>
                    <b>
                      {r.done}
                      <small>/{r.total}</small>
                    </b>
                  </span>
                  <span className="cc-ring-name">
                    <Icon name={r.icon} size={13} />
                    {r.label}s
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
        <div className="cc-load-stats">
          <button type="button" className={overdue ? 'late' : ''} onClick={() => go('tasks')} aria-label={`${overdue} overdue`}>
            <small>Overdue</small>
            <b>
              <CountUp value={overdue} delay={lead + 600} />
            </b>
          </button>
          <button type="button" onClick={() => setDay(0)} aria-label={`${dueToday} on today`}>
            <small>Today</small>
            <b>
              <CountUp value={dueToday} delay={lead + 660} />
            </b>
          </button>
          <button type="button" onClick={() => go('tasks')} title="Open tasks and meetings in the next 7 days" aria-label={`${nextWeek} coming up in the next 7 days`}>
            <small>Upcoming</small>
            <b>
              <CountUp value={nextWeek} delay={lead + 720} />
            </b>
          </button>
        </div>
      </div>
    </section>
  )
}

/* ---------------- Pipeline by stage: Jet's hatched capsules ---------------- */
const PIPE_VIEWS = [
  { key: 'all', label: 'Open pipeline' },
  { key: 'weighted', label: 'Weighted' },
  { key: 'soon', label: 'Next 30 days' },
]

function PipelineCard({ lead }) {
  const { deals, go } = useCrm()
  const [view, setView] = useState('all')
  const [hot, setHot] = useState(null)
  const cols = useMemo(() => {
    const open = deals.filter((d) => isOpen(d) && (view !== 'soon' || d.expected <= 30))
    const worth = (d) => (view === 'weighted' ? (d.value * stageOf(d.stage).prob) / 100 : d.value)
    return OPEN_STAGES.map((key) => {
      const list = open.filter((d) => d.stage === key)
      return { key, name: stageOf(key).label, count: list.length, value: sum(list.map(worth)) }
    })
  }, [deals, view])
  const total = sum(cols.map((c) => c.value))
  const peak = Math.max(1, ...cols.map((c) => c.value))
  const top = cols.reduce((b, c, i) => (c.value > cols[b].value ? i : b), 0)
  const on = hot ?? top

  return (
    <section className="card fx-card cc-pipe" style={{ '--d': '120ms' }}>
      <header className="fx-card-head rv" style={{ '--i': 0 }}>
        <div>
          <h2 className="fx-title">Pipeline by stage</h2>
          <strong className="cc-big">
            <CountUp value={total} format={money} delay={lead + 200} />
          </strong>
        </div>
        <div className="fx-head-actions">
          <Dropdown value={view} options={PIPE_VIEWS} onChange={setView} label="Pipeline view" />
          <button type="button" className="fx-round soft" onClick={() => go('pipeline')} aria-label="Open pipeline">
            <Icon name="arrowUpRight" size={20} />
          </button>
        </div>
      </header>
      <div className="cc-cols" onMouseLeave={() => setHot(null)}>
        {cols.map((c, i) => (
          <button
            key={c.key}
            type="button"
            className={`cc-col ${i === on ? 'on' : ''}`}
            style={{ '--i': i }}
            onMouseEnter={() => setHot(i)}
            onFocus={() => setHot(i)}
            onClick={() => go('pipeline')}
            aria-label={`${c.name}: ${money(c.value)}, ${c.count} deals`}
          >
            <span className="cc-col-track">
              <span className="cc-col-bar" style={{ height: `${Math.max(22, (c.value / peak) * 100)}%` }}>
                <b className="cc-col-tip">
                  {money(c.value)}
                  <small>{c.count} deals</small>
                </b>
              </span>
            </span>
            <em>{c.name}</em>
          </button>
        ))}
      </div>
    </section>
  )
}

/* ---------------- Hot leads: the coral card ---------------- */
function LeadsCard({ lead }) {
  const { leads, go } = useCrm()
  const live = leads.filter((l) => l.status !== 'converted' && l.status !== 'unqualified')
  const rows = [
    { key: 'hot', label: 'Hot', hint: '75+', n: live.filter((l) => l.score >= 75).length },
    { key: 'warm', label: 'Warm', hint: '50–74', n: live.filter((l) => l.score >= 50 && l.score < 75).length },
    { key: 'cold', label: 'Cold', hint: '< 50', n: live.filter((l) => l.score < 50).length },
  ]
  const peak = Math.max(1, ...rows.map((r) => r.n))
  return (
    <section className="card fx-card cc-leads" style={{ '--d': '180ms' }}>
      <header className="fx-card-head rv" style={{ '--i': 0 }}>
        <h2 className="fx-title">Hot leads</h2>
        <button type="button" className="fx-round glass" onClick={() => go('leads')} aria-label="Open leads">
          <Icon name="arrowUpRight" size={20} />
        </button>
      </header>
      <div className="cc-leads-num rv" style={{ '--i': 1 }}>
        <strong>
          <CountUp value={rows[0].n} delay={lead + 250} />
        </strong>
        <small>
          of {live.length}
          <br />
          open leads
        </small>
      </div>
      <ul className="cc-leads-rows">
        {rows.map((r, i) => (
          <li key={r.key} style={{ '--r': i }}>
            <span>
              {r.label} <em>{r.hint}</em>
            </span>
            <span className="cc-leads-track">
              <i style={{ width: `${(r.n / peak) * 100}%`, '--delay': `${lead + 400 + i * 90}ms` }} />
            </span>
            <b>{r.n}</b>
          </li>
        ))}
      </ul>
    </section>
  )
}

/* ---------------- Sales team: quota attainment, who's online, who's on a call ---------------- */
function TeamCard() {
  const { deals, members, addMember, go } = useCrm()
  const reps = useMemo(() => Object.fromEntries(computeMetrics(deals, 3, 'all').reps.map((r) => [r.key, r])), [deals])
  const team = [{ id: 'me', online: true }, ...members]
  const online = team.filter((m) => m.online)
  const [turn, setTurn] = useState(0)
  const talking = online.length ? online[turn % online.length].id : null
  useEffect(() => {
    const t = window.setInterval(() => setTurn((n) => n + 1), 4200)
    return () => window.clearInterval(t)
  }, [])
  const sorted = [...team].sort((a, b) => (reps[b.id]?.attainment ?? -1) - (reps[a.id]?.attainment ?? -1))

  return (
    <section className="card fx-card cc-team" style={{ '--d': '160ms' }}>
      <header className="fx-card-head rv" style={{ '--i': 0 }}>
        <div>
          <h2 className="fx-title">Sales team</h2>
          <small className="fx-muted">
            Quota attainment · {online.length} of {team.length} online
          </small>
        </div>
        <button
          type="button"
          className="fx-round soft"
          onClick={(e) => {
            if (addMember()) burstFrom(e, { count: 14 })
          }}
          aria-label="Add a rep"
        >
          <Icon name="plus" size={20} />
        </button>
      </header>
      <ul className="cc-team-list">
        {sorted.map((m, i) => {
          const r = reps[m.id]
          const att = r?.attainment
          return (
            <li key={m.id} className={m.fresh ? 'fresh' : ''} style={{ '--r': i }}>
              <button type="button" onClick={() => go(m.id === 'me' ? 'profile' : 'pipeline')}>
                <span className={`cc-avatar ${m.online ? 'online' : ''} ${talking === m.id ? 'talking' : ''}`} title={talking === m.id ? 'On a call' : m.online ? 'Online' : 'Away'}>
                  <Face id={m.id} size={38} />
                </span>
                <span className="cc-team-name">
                  <strong>{m.id === 'me' ? 'You' : TEAM[m.id].name}</strong>
                  <small>{talking === m.id ? 'On a call' : r ? `${r.deals} deals won` : 'New rep'}</small>
                </span>
                <span className="fx-track cc-team-track">
                  <i style={{ width: `${Math.min(100, att ?? 0)}%` }} />
                </span>
                <span className={`fx-pill ${att == null ? '' : att >= 100 ? 'green' : att >= 75 ? 'amber' : 'red'}`}>{att == null ? 'New' : `${att}%`}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

/* ---------------- Follow-ups: the gauge ---------------- */
function GoalCard({ lead }) {
  const { tasks, deals, go } = useCrm()
  const [range, setRange] = useState('week')
  const doneNow = tasks.filter((t) => t.done).length
  const base = range === 'week' ? { done: 47, total: 83 - tasks.length } : { done: 186, total: 240 - tasks.length }
  const done = base.done + doneNow
  const total = base.total + tasks.length
  const days = range === 'week' ? 7 : 30
  const won = deals.filter((d) => d.stage === 'won' && d.closed >= -days).length
  const open = deals.filter(isOpen).length

  return (
    <section className="card fx-card cc-goal" style={{ '--d': '220ms' }}>
      <header className="fx-card-head rv" style={{ '--i': 0 }}>
        <h2 className="fx-title">Follow-ups</h2>
        <div className="cc-chips" role="tablist" aria-label="Range">
          {[
            ['week', 'Week'],
            ['month', 'Month'],
          ].map(([k, l]) => (
            <button key={k} type="button" role="tab" aria-selected={range === k} className={range === k ? 'on' : ''} onClick={() => setRange(k)}>
              {l}
            </button>
          ))}
        </div>
      </header>
      <div className="cc-gauge rv" style={{ '--i': 1 }}>
        <Gauge pct={done / total} />
        <div className="cc-gauge-num">
          <strong>
            <CountUp value={done} delay={lead + 250} />
            <em>/{total}</em>
          </strong>
          <small>done this {range}</small>
        </div>
      </div>
      <div className="cc-mini rv" style={{ '--i': 2 }}>
        <button type="button" onClick={() => go('pipeline')}>
          <small>Deals won · {days}d</small>
          <b>
            <CountUp value={won} delay={lead + 350} />
          </b>
        </button>
        <button type="button" onClick={() => go('pipeline')}>
          <small>In progress</small>
          <b>
            <CountUp value={open} delay={lead + 420} />
          </b>
        </button>
      </div>
    </section>
  )
}

/* ---------------- Top deal: Jet's dark card ---------------- */
const CHECKS = ['Qualified', 'Proposal', 'Negotiation']

function TopDealCard() {
  const { deals, moveDeal, go } = useCrm()
  const deal = useMemo(
    () =>
      deals
        .filter((d) => d.stage === 'proposal' || d.stage === 'negotiation')
        .sort((a, b) => (b.value * stageOf(b.stage).prob) / 100 - (a.value * stageOf(a.stage).prob) / 100)[0],
    [deals],
  )
  if (!deal) {
    return (
      <section className="card cc-top" style={{ '--d': '260ms' }}>
        <span className="cc-top-label">Top deal</span>
        <strong className="cc-top-name">No late-stage deals</strong>
        <p className="cc-top-sub">Move a deal to Proposal or Negotiation and it will show up here.</p>
        <button type="button" className="btn lg cc-top-open" onClick={() => go('pipeline')}>
          Open pipeline
        </button>
      </section>
    )
  }
  const reached = stageIndex(deal.stage)
  const s = stageOf(deal.stage)
  return (
    <section className="card cc-top" style={{ '--d': '260ms' }} key={deal.id}>
      <header className="cc-top-head rv" style={{ '--i': 0 }}>
        <span className="cc-top-label">
          <Icon name="trend" size={14} stroke={2.2} /> Top deal
        </span>
        <Flag code={deal.country} size={30} />
      </header>
      <strong className="cc-top-name rv" style={{ '--i': 1 }}>
        {deal.company}
      </strong>
      <div className="fx-meet-tags rv" style={{ '--i': 2 }}>
        <span className="fx-tag orange">{s.label}</span>
        <span className="fx-tag">
          <Icon name="clock" size={13} />
          Closes {dayLabel(deal.expected)}
        </span>
        <span className="fx-tag">{s.prob}% likely</span>
      </div>
      <ol className="cc-steps rv" style={{ '--i': 3 }} aria-label="Stages passed">
        {CHECKS.map((c, i) => (
          <li key={c} className={reached >= i + 1 ? 'done' : ''}>
            <i>{reached >= i + 1 ? <Icon name="check" size={11} stroke={3} /> : null}</i>
            {c}
          </li>
        ))}
      </ol>
      <footer className="cc-top-foot rv" style={{ '--i': 4 }}>
        <Face id={deal.owner} size={36} />
        <span className="cc-top-value">
          <b>{usd(deal.value)}</b>
          <small>
            {deal.title} · {firstName(deal.owner)}
          </small>
        </span>
        <button type="button" className="fx-meet-join" onClick={() => moveDeal(deal, 'won')} aria-label={`Mark ${deal.company} as won`} title="Mark as won">
          <Icon name="check" size={20} stroke={2.2} />
        </button>
      </footer>
    </section>
  )
}

/* ---------------- Closing soon: deal rows by close date ---------------- */
function ClosingCard() {
  const { deals, go, openFx } = useCrm()
  const list = useMemo(
    () =>
      deals
        .filter(isOpen)
        .sort((a, b) => a.expected - b.expected)
        .slice(0, 6),
    [deals],
  )
  return (
    <section className="card fx-card cc-soon" style={{ '--d': '300ms' }}>
      <header className="fx-card-head rv" style={{ '--i': 0 }}>
        <div>
          <h2 className="fx-title">Closing soon</h2>
          <small className="fx-muted">Open deals by expected close date</small>
        </div>
        <div className="fx-head-actions">
          <button type="button" className="fx-round soft" onClick={() => openFx('deal')} aria-label="New deal">
            <Icon name="plus" size={20} />
          </button>
          <button type="button" className="fx-round soft" onClick={() => go('pipeline')} aria-label="Open pipeline">
            <Icon name="arrowUpRight" size={20} />
          </button>
        </div>
      </header>
      <ul className="cc-soon-list">
        {list.map((d, i) => {
          const s = stageOf(d.stage)
          return (
            <li key={d.id} style={{ '--r': i }}>
              <button type="button" onClick={() => go('pipeline')}>
                <Flag code={d.country} size={32} />
                <span className="cc-soon-name">
                  <strong>{d.company}</strong>
                  <small>{d.title}</small>
                </span>
                <Face id={d.owner} size={28} />
                <span className={`cc-days ${d.expected <= 3 ? 'urgent' : ''}`}>{d.expected <= 0 ? 'Today' : `in ${d.expected}d`}</span>
                <span className="cc-prob">
                  <span className="fx-track">
                    <i style={{ width: `${s.prob}%` }} />
                  </span>
                  <small>{s.prob}%</small>
                </span>
                <b className="cc-soon-val">{usd(d.value)}</b>
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

/* ---------------- Deal updates: a live feed ---------------- */
const NOTE_TABS = [
  { key: 'all', label: 'All' },
  { key: 'deals', label: 'Deals' },
  { key: 'mentions', label: 'Mentions' },
]
const NOTES = [
  { id: 'n1', who: 'ava', tab: 'deals', icon: 'kanban', text: 'moved “Helios renewal” to Negotiation · $42,000', time: '30 min ago' },
  { id: 'n2', who: 'leo', tab: 'mentions', icon: 'chat', text: 'mentioned you on Vertex Labs: “Can you join Thursday’s demo?”', time: '1 hour ago' },
  { id: 'n3', who: 'zoe', tab: 'deals', icon: 'receipt', text: 'sent quote Q-1042 to Mazla Inc. for the onboarding revamp', time: '3 hours ago' },
  { id: 'n4', who: 'omar', tab: 'mentions', icon: 'chat', text: 'commented on Atlas Corp: “Legal approved the new terms 🎉”', time: 'Yesterday' },
  { id: 'n5', who: 'nina', tab: 'deals', icon: 'leads', text: 'assigned you a hot lead from Orchid Labs (score 91)', time: '2 days ago' },
]
const LIVE_NOTES = [
  { id: 'ln1', who: 'sam', tab: 'deals', icon: 'check', text: 'closed Brightline Media · $28,400 — first multi-year deal of the month' },
  { id: 'ln2', who: 'ava', tab: 'mentions', icon: 'chat', text: 'mentioned you: “Pricing deck for Quanta is ready for review”' },
  { id: 'ln3', who: 'leo', tab: 'deals', icon: 'kanban', text: 'moved Bluebird Health to Proposal · $19,600' },
  { id: 'ln4', who: 'zoe', tab: 'mentions', icon: 'chat', text: 'replied on Helios: “They want the renewal signed before Dec 1”' },
]

function UpdatesCard() {
  const { toast } = useApp()
  const [tab, setTab] = useState('all')
  const [muted, setMuted] = useState(false)
  const [notes, setNotes] = useState(NOTES)
  const [fresh, setFresh] = useState(0)
  const list = useRef(null)
  const queue = useRef(0)
  const items = tab === 'all' ? notes : notes.filter((n) => n.tab === tab)
  useFlip(list, items.length)

  useEffect(() => {
    if (muted) return undefined
    let timer = 0
    const drop = () => {
      const next = LIVE_NOTES[queue.current]
      if (!next) return
      queue.current += 1
      setNotes((all) => [{ ...next, fresh: true, time: 'Just now' }, ...all])
      setFresh((n) => n + 1)
      timer = window.setTimeout(drop, 16000)
    }
    timer = window.setTimeout(drop, queue.current ? 16000 : 9000)
    return () => window.clearTimeout(timer)
  }, [muted])

  return (
    <section className={`card fx-card cc-updates ${muted ? 'muted' : ''}`} style={{ '--d': '340ms' }}>
      <header className="fx-card-head rv" style={{ '--i': 0 }}>
        <h2 className="fx-title">
          Deal updates
          {fresh ? (
            <em key={fresh} className="cc-count">
              {fresh}
            </em>
          ) : null}
        </h2>
        <button
          type="button"
          className={`fx-round soft ${muted ? '' : 'on'}`}
          onClick={() => {
            setMuted((m) => !m)
            toast(muted ? 'Updates on' : 'Updates muted', muted ? 'You’ll see changes as they happen.' : 'We’ll hold updates until you turn them back on.', { icon: muted ? 'bell' : 'bellOff' })
          }}
          aria-pressed={!muted}
          aria-label={muted ? 'Turn updates on' : 'Mute updates'}
        >
          <Icon name={muted ? 'bellOff' : 'bell'} size={19} />
        </button>
      </header>
      <div className="cc-chips rv" style={{ '--i': 1 }} role="tablist" aria-label="Filter updates">
        {NOTE_TABS.map((t) => (
          <button key={t.key} type="button" role="tab" aria-selected={tab === t.key} className={tab === t.key ? 'on' : ''} onClick={() => setTab(t.key)}>
            {t.label}
          </button>
        ))}
      </div>
      <ul className="cc-feed" key={tab} ref={list} onPointerEnter={() => setFresh(0)}>
        {items.slice(0, 5).map((n, i) => (
          <li key={n.id} data-flip={n.id} className={n.fresh ? 'fresh' : ''} style={{ '--r': i }}>
            <span className="cc-feed-face">
              <Face id={n.who} size={36} />
              <i>
                <Icon name={n.icon} size={10} stroke={2.6} />
              </i>
            </span>
            <p>
              <b>{firstName(n.who)}</b> {n.text}
              <small>{n.time}</small>
            </p>
            <button
              type="button"
              className="cc-link"
              onClick={() => {
                navigator.clipboard?.writeText(`${window.location.origin}${import.meta.env.BASE_URL}#/updates/${n.id}`).catch(() => {})
                toast('Link copied', `Shareable link to ${firstName(n.who)}’s update.`, { icon: 'link' })
              }}
              aria-label="Copy link"
            >
              <Icon name="link" size={14} stroke={2} />
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

/* ---------------- the command centre ---------------- */
export default function CommandCenter({ lead }) {
  return (
    <div className="cc">
      <TargetCard lead={lead} />
      <TodayCard lead={lead} />
      <PipelineCard lead={lead} />
      <LeadsCard lead={lead} />
      <TeamCard />
      <GoalCard lead={lead} />
      <TopDealCard />
      <ClosingCard />
      <UpdatesCard />
    </div>
  )
}
