import { useMemo, useState } from 'react'
import Icon from '../components/Icon'
import { CountUp, Dropdown, Segmented } from '../components/ui'
import { useApp } from '../lib/store'
import { usd } from '../lib/format'
import { useCrm } from './store'
import { Face, Flag } from './Marks'
import { BarList, ColumnChart, Donut, Funnel, Legend, LineChart, SegmentBar, Sparkline } from './Charts'
import { compact, money } from '../lib/numbers'
import { OWNERS, SOURCES, computeMetrics, dayLabel, dueTone, firstName, stageOf, taskTypeOf } from './crm'
import { TEAM } from './data'

/* ------------------------------------------------------------------
   The CRM "Sales overview" on the dashboard. One filter row (period
   and owner) scopes every card below it, and every card is computed
   from the shared deal list, so the pipeline, leads and tasks pages
   feed straight into these numbers.
   ------------------------------------------------------------------ */

const PERIODS = [
  { key: 3, label: '3M' },
  { key: 6, label: '6M' },
  { key: 12, label: '12M' },
]
const PERIOD_TEXT = { 3: 'Last 3 months', 6: 'Last 6 months', 12: 'Last 12 months' }
const SOURCE_COLOR = Object.fromEntries(SOURCES.map((s, i) => [s.key, `var(--c${i + 1})`]))

const STAGE_TONE = { lead: '', qualified: 'blue', proposal: 'amber', negotiation: 'orange', won: 'green', lost: 'red' }
export function StagePill({ stage }) {
  return <span className={`fx-pill ${STAGE_TONE[stage] ?? ''}`}>{stageOf(stage).label}</span>
}

/* ---------------- KPI tile ---------------- */
function KpiTile({ k, i, lead, accent }) {
  const good = k.lowerIsBetter ? k.delta <= 0 : k.delta >= 0
  const fmt = k.money ? money : k.suffix ? (n) => `${Math.round(n)}${k.suffix}` : (n) => Math.round(n).toLocaleString('en-US')
  return (
    <section className={`card fx-card crm-kpi ${accent ? 'accent' : ''}`} style={{ '--d': `${40 + i * 50}ms` }}>
      <span className="crm-kpi-label rv" style={{ '--i': 0 }}>
        {k.label}
      </span>
      <strong className="rv" style={{ '--i': 1 }}>
        <CountUp value={k.value} format={fmt} delay={lead + 200 + i * 80} duration={1200} />
      </strong>
      <span className="crm-kpi-foot rv" style={{ '--i': 2 }}>
        <span className={`crm-delta ${good ? 'up' : 'down'}`}>
          <Icon name={k.delta >= 0 ? 'arrowUp' : 'arrowDown'} size={12} stroke={2.4} />
          {Math.abs(k.delta)}
          {k.deltaUnit ? ` ${k.deltaUnit}` : '%'}
        </span>
        <small>vs previous</small>
      </span>
      <Sparkline values={k.spark} color={accent ? '#fff' : 'var(--c1)'} />
    </section>
  )
}

/* ---------------- Revenue vs target (line) ---------------- */
function RevenueCard({ m, lead }) {
  const att = m.totalTarget ? Math.round((m.totalRevenue / m.totalTarget) * 100) : 0
  return (
    <section className="card fx-card crm-revenue" style={{ '--d': '120ms' }}>
      <header className="fx-card-head">
        <div>
          <h3 className="fx-title rv" style={{ '--i': 0 }}>
            Revenue vs Target
          </h3>
          <small className="fx-muted rv" style={{ '--i': 1 }}>
            Won deals per month against the monthly target
          </small>
        </div>
        <Legend
          className="rv"
          items={[
            { label: 'Revenue', color: 'var(--c1)', line: true },
            { label: 'Target', color: 'var(--ch-target)', line: true, dashed: true },
          ]}
        />
      </header>
      <div className="crm-rev-sum rv" style={{ '--i': 2 }}>
        <strong>
          <CountUp value={m.totalRevenue} format={usd} delay={lead + 250} duration={1300} />
        </strong>
        <span className="fx-muted">of {usd(m.totalTarget)} target</span>
        <span className="crm-meter" role="img" aria-label={`${att}% of target`}>
          <i style={{ width: `${Math.min(100, att)}%` }} />
        </span>
        <b className={`crm-att ${att >= 100 ? 'ok' : ''}`}>{att}%</b>
      </div>
      <LineChart
        labels={m.labels}
        format={usd}
        axisFormat={money}
        series={[
          { key: 'rev', label: 'Revenue', color: 'var(--c1)', values: m.revenue },
          { key: 'tgt', label: 'Target', color: 'var(--ch-target)', values: m.target, dashed: true },
        ]}
      />
    </section>
  )
}

/* ---------------- Sales funnel (horizontal, ordered) ---------------- */
function FunnelCard({ m, lead }) {
  const overall = m.funnel[0].value ? Math.round((m.funnel[4].value / m.funnel[0].value) * 100) : 0
  return (
    <section className="card fx-card crm-funnel" style={{ '--d': '170ms' }}>
      <header className="fx-card-head">
        <div>
          <h3 className="fx-title rv" style={{ '--i': 0 }}>
            Sales Funnel
          </h3>
          <small className="fx-muted rv" style={{ '--i': 1 }}>
            Deals opened in the period, by the furthest stage reached
          </small>
        </div>
        <span className="fx-pill green rv" style={{ '--i': 1 }}>
          {overall}% lead → won
        </span>
      </header>
      <Funnel stages={m.funnel} lead={lead + 300} />
      <footer className="crm-split rv" style={{ '--i': 3 }}>
        <span>
          <small>Open pipeline</small>
          <b>{money(m.pipelineValue)}</b>
        </span>
        <span>
          <small>Weighted forecast</small>
          <b>{money(m.weighted)}</b>
        </span>
        <span>
          <small>Open deals</small>
          <b>{m.openCount}</b>
        </span>
      </footer>
    </section>
  )
}

/* ---------------- Won vs lost (vertical, grouped) ---------------- */
function WinLossCard({ m }) {
  const won = m.won.reduce((a, v) => a + v, 0)
  const lost = m.lost.reduce((a, v) => a + v, 0)
  return (
    <section className="card fx-card crm-winloss" style={{ '--d': '200ms' }}>
      <header className="fx-card-head">
        <div>
          <h3 className="fx-title rv" style={{ '--i': 0 }}>
            Deals Won vs Lost
          </h3>
          <small className="fx-muted rv" style={{ '--i': 1 }}>
            {won} won · {lost} lost · {won + lost ? Math.round((won / (won + lost)) * 100) : 0}% win rate
          </small>
        </div>
        <Legend
          className="rv"
          items={[
            { label: 'Won', color: 'var(--c1)' },
            { label: 'Lost', color: 'var(--ch-neutral)' },
          ]}
        />
      </header>
      <ColumnChart
        labels={m.labels}
        format={(n) => `${Math.round(n)} deals`}
        axisFormat={compact}
        series={[
          { key: 'won', label: 'Won', color: 'var(--c1)', values: m.won },
          { key: 'lost', label: 'Lost', color: 'var(--ch-neutral)', values: m.lost },
        ]}
      />
    </section>
  )
}

/* ---------------- Lead sources (donut) ---------------- */
function SourcesCard({ m }) {
  const best = [...m.sources].sort((a, b) => b.winRate - a.winRate)[0]
  return (
    <section className="card fx-card crm-sources" style={{ '--d': '240ms' }}>
      <header className="fx-card-head">
        <div>
          <h3 className="fx-title rv" style={{ '--i': 0 }}>
            Lead Sources
          </h3>
          <small className="fx-muted rv" style={{ '--i': 1 }}>
            Where new deals came from
          </small>
        </div>
      </header>
      <Donut parts={m.sources.map((s) => ({ key: s.key, label: s.label, value: s.value, color: SOURCE_COLOR[s.key] }))} centerLabel="New leads" size={176} />
      {best ? (
        <p className="crm-note rv" style={{ '--i': 4 }}>
          <Icon name="sparkle" size={15} />
          <span>
            <b>{best.label}</b> converts best: {best.winRate}% of its closed deals were won.
          </span>
        </p>
      ) : null}
    </section>
  )
}

/* ---------------- Top performers (horizontal) ---------------- */
function LeaderboardCard({ m, owner, lead }) {
  return (
    <section className="card fx-card crm-leaders" style={{ '--d': '280ms' }}>
      <header className="fx-card-head">
        <div>
          <h3 className="fx-title rv" style={{ '--i': 0 }}>
            Top Performers
          </h3>
          <small className="fx-muted rv" style={{ '--i': 1 }}>
            Revenue won · the line marks each rep’s {money(m.quota)} quota
          </small>
        </div>
      </header>
      <BarList
        lead={lead + 300}
        format={money}
        highlight={owner === 'all' ? null : owner}
        marker={m.quota}
        markerLabel={`Quota ${usd(m.quota)}`}
        rows={m.reps.map((r) => ({
          key: r.key,
          label: firstName(r.key),
          sub: `${r.deals} deals`,
          value: r.value,
          lead: <Face id={r.key} size={30} />,
          extra: <span className={`fx-pill ${r.attainment >= 100 ? 'green' : r.attainment >= 75 ? 'amber' : 'red'}`}>{r.attainment}%</span>,
        }))}
      />
    </section>
  )
}

/* ---------------- Recent deals (table) ---------------- */
function RecentDeals({ m }) {
  const { go } = useCrm()
  return (
    <section className="card fx-card crm-recent" style={{ '--d': '300ms' }}>
      <header className="fx-card-head">
        <div>
          <h3 className="fx-title rv" style={{ '--i': 0 }}>
            Recent Deals
          </h3>
          <small className="fx-muted rv" style={{ '--i': 1 }}>
            Latest opened or closed
          </small>
        </div>
        <button type="button" className="btn tiny rv" style={{ '--i': 1 }} onClick={() => go('pipeline')}>
          Open pipeline <Icon name="arrowRight" size={14} />
        </button>
      </header>
      <div className="crm-table">
        <div className="crm-tr th">
          <span>Deal</span>
          <span>Owner</span>
          <span>Stage</span>
          <span className="num">Value</span>
          <span className="num">Close</span>
        </div>
        {m.recent.map((d, i) => (
          <button key={d.id} type="button" className="crm-tr" style={{ '--r': i }} onClick={() => go('pipeline')}>
            <span className="crm-deal-cell">
              <Flag code={d.country} size={28} />
              <span>
                <strong>{d.company}</strong>
                <small>
                  {d.title} · {d.id}
                </small>
              </span>
            </span>
            <span className="crm-owner">
              <Face id={d.owner} size={26} />
              {firstName(d.owner)}
            </span>
            <span>
              <StagePill stage={d.stage} />
            </span>
            <span className="num mono">{usd(d.value)}</span>
            <span className="num fx-muted">{dayLabel(d.closed ?? d.expected)}</span>
          </button>
        ))}
        {m.recent.length === 0 ? <p className="fx-muted crm-empty">No deals for this owner yet.</p> : null}
      </div>
    </section>
  )
}

/* ---------------- Tasks & follow-ups ---------------- */
export function TaskCheck({ task, onToggle }) {
  return (
    <button type="button" className={`crm-check ${task.done ? 'on' : ''}`} onClick={() => onToggle(task)} aria-label={task.done ? `Mark “${task.title}” as not done` : `Complete “${task.title}”`} aria-pressed={task.done}>
      <Icon name="check" size={14} stroke={2.6} />
    </button>
  )
}

function TasksCard() {
  const { tasks, toggleTask, openFx, go } = useCrm()
  const open = tasks.filter((t) => !t.done).sort((a, b) => a.due - b.due)
  const overdue = open.filter((t) => t.due < 0).length
  return (
    <section className="card fx-card crm-tasks" style={{ '--d': '340ms' }}>
      <header className="fx-card-head">
        <div>
          <h3 className="fx-title rv" style={{ '--i': 0 }}>
            Tasks & Follow-ups
          </h3>
          <small className="fx-muted rv" style={{ '--i': 1 }}>
            {open.length} open{overdue ? ` · ${overdue} overdue` : ''}
          </small>
        </div>
        <button type="button" className="fx-round soft rv" style={{ '--i': 1 }} onClick={() => openFx('task')} aria-label="New task">
          <Icon name="plus" size={20} />
        </button>
      </header>
      <ul className="crm-task-list">
        {open.slice(0, 5).map((t, i) => (
          <li key={t.id} className="crm-task" style={{ '--r': i }}>
            <TaskCheck task={t} onToggle={toggleTask} />
            <span className="crm-task-ic">
              <Icon name={taskTypeOf(t.type).icon} size={15} />
            </span>
            <span className="crm-task-body">
              <strong>{t.title}</strong>
              <small>{t.company}</small>
            </span>
            <span className={`fx-pill ${dueTone(t)}`}>{t.due < 0 ? `${-t.due}d overdue` : dayLabel(t.due)}</span>
          </li>
        ))}
        {open.length === 0 ? <li className="fx-muted crm-empty">All caught up 🎉</li> : null}
      </ul>
      <button type="button" className="crm-more" onClick={() => go('tasks')}>
        See all tasks <Icon name="arrowRight" size={14} />
      </button>
    </section>
  )
}

/* ---------------- Sales activity (vertical, stacked) ---------------- */
function ActivityMix({ m }) {
  const totals = Object.fromEntries(Object.entries(m.activity).map(([k, row]) => [k, row.reduce((a, v) => a + v, 0)]))
  const series = [
    { key: 'calls', label: 'Calls', color: 'var(--c1)', values: m.activity.calls },
    { key: 'emails', label: 'Emails', color: 'var(--c2)', values: m.activity.emails },
    { key: 'meetings', label: 'Meetings', color: 'var(--c3)', values: m.activity.meetings },
  ]
  return (
    <section className="card fx-card crm-activity" style={{ '--d': '360ms' }}>
      <header className="fx-card-head">
        <div>
          <h3 className="fx-title rv" style={{ '--i': 0 }}>
            Sales Activity
          </h3>
          <small className="fx-muted rv" style={{ '--i': 1 }}>
            {compact(totals.calls)} calls · {compact(totals.emails)} emails · {compact(totals.meetings)} meetings
          </small>
        </div>
        <Legend className="rv" items={series} />
      </header>
      <ColumnChart labels={['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']} series={series} stacked format={(n) => Math.round(n).toLocaleString('en-US')} height={210} />
    </section>
  )
}

/* ---------------- Revenue by region (horizontal) ---------------- */
function RegionsCard({ m, lead }) {
  const total = m.regions.reduce((a, r) => a + r.value, 0) || 1
  return (
    <section className="card fx-card crm-regions" style={{ '--d': '390ms' }}>
      <header className="fx-card-head">
        <div>
          <h3 className="fx-title rv" style={{ '--i': 0 }}>
            Revenue by Region
          </h3>
          <small className="fx-muted rv" style={{ '--i': 1 }}>
            Won revenue · {money(total)} in total
          </small>
        </div>
      </header>
      <BarList
        lead={lead + 300}
        format={money}
        rows={m.regions.map((r) => ({
          key: r.key,
          label: r.label,
          value: r.value,
          lead: <Flag code={r.flag} size={26} />,
          extra: <em className="crm-share">{Math.round((r.value / total) * 100)}%</em>,
        }))}
      />
    </section>
  )
}

/* ---------------- Customer satisfaction ---------------- */
function SatisfactionCard({ m, lead }) {
  const { nps } = m
  const delta = nps.score - nps.prevNps
  return (
    <section className="card fx-card crm-csat" style={{ '--d': '420ms' }}>
      <header className="fx-card-head">
        <div>
          <h3 className="fx-title rv" style={{ '--i': 0 }}>
            Customer Satisfaction
          </h3>
          <small className="fx-muted rv" style={{ '--i': 1 }}>
            {nps.responses.toLocaleString('en-US')} survey responses
          </small>
        </div>
      </header>
      <div className="crm-nps rv" style={{ '--i': 2 }}>
        <span>
          <small>Net Promoter Score</small>
          <strong>
            <CountUp value={nps.score} delay={lead + 300} duration={1100} />
          </strong>
          <span className={`crm-delta ${delta >= 0 ? 'up' : 'down'}`}>
            <Icon name={delta >= 0 ? 'arrowUp' : 'arrowDown'} size={12} stroke={2.4} />
            {Math.abs(delta)} pts
          </span>
        </span>
        <span>
          <small>CSAT</small>
          <strong>
            <CountUp value={nps.csat} format={(n) => n.toFixed(1)} delay={lead + 350} duration={1100} />
            <em>/5</em>
          </strong>
          <span className="crm-stars" aria-label={`${nps.csat} out of 5 stars`}>
            {[1, 2, 3, 4, 5].map((s) => (
              <i key={s} style={{ '--fill': `${Math.max(0, Math.min(1, nps.csat - s + 1)) * 100}%` }} />
            ))}
          </span>
        </span>
      </div>
      <SegmentBar
        parts={[
          { key: 'pro', label: 'Promoters', value: nps.promoters, tone: 'good' },
          { key: 'pas', label: 'Passives', value: nps.passives, tone: 'neutral' },
          { key: 'det', label: 'Detractors', value: nps.detractors, tone: 'bad' },
        ]}
      />
      <div className="crm-seg-legend">
        <span>
          <i className="good" />
          Promoters <small>9–10</small>
        </span>
        <span>
          <i className="neutral" />
          Passives <small>7–8</small>
        </span>
        <span>
          <i className="bad" />
          Detractors <small>0–6</small>
        </span>
      </div>
    </section>
  )
}

/* ---------------- the whole section ---------------- */
export default function SalesOverview({ lead }) {
  const { toast } = useApp()
  const { deals, openFx } = useCrm()
  const [period, setPeriod] = useState(12)
  const [owner, setOwner] = useState('all')
  const m = useMemo(() => computeMetrics(deals, period, owner), [deals, period, owner])
  const owners = [{ key: 'all', label: 'Everyone' }, ...OWNERS.map((o) => ({ key: o, label: o === 'me' ? 'You' : TEAM[o].name }))]

  const exportCsv = () => {
    const rows = [
      ['Month', 'Revenue', 'Target', 'Deals won', 'Deals lost', 'New leads'],
      ...m.labels.map((l, i) => [l, m.revenue[i], m.target[i], m.won[i], m.lost[i], m.created[i]]),
      [],
      ['KPI', 'Value', 'Change vs previous period'],
      ...m.kpis.map((k) => [k.label, Math.round(k.value), `${k.delta}${k.deltaUnit ? ` ${k.deltaUnit}` : '%'}`]),
    ]
    const blob = new Blob([rows.map((r) => r.join(',')).join('\n')], { type: 'text/csv' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `jet-sales-${period}m.csv`
    a.click()
    URL.revokeObjectURL(a.href)
    toast('Report exported', `jet-sales-${period}m.csv downloaded`, { icon: 'download' })
  }

  return (
    <section className="crm" aria-label="Sales overview">
      <div className="crm-head">
        <div className="rv" style={{ '--i': 0 }}>
          <h2 className="crm-h">Sales overview</h2>
          <small className="fx-muted">
            {PERIOD_TEXT[period]} · {owner === 'all' ? 'whole team' : owner === 'me' ? 'your deals' : `${TEAM[owner].name}’s deals`}
          </small>
        </div>
        <div className="crm-filters rv" style={{ '--i': 1 }}>
          <Segmented items={PERIODS} value={period} onChange={setPeriod} />
          <Dropdown value={owner} options={owners} onChange={setOwner} label="Deal owner" />
          <button type="button" className="fx-round soft" onClick={exportCsv} aria-label="Export report" title="Export report (CSV)">
            <Icon name="download" size={20} />
          </button>
          <button type="button" className="btn solid lg" onClick={() => openFx('deal')}>
            <Icon name="plus" size={18} />
            New deal
          </button>
        </div>
      </div>

      <div className="crm-kpis">
        {m.kpis.map((k, i) => (
          <KpiTile key={k.key} k={k} i={i} lead={lead} accent={i === 0} />
        ))}
      </div>

      <div className="crm-grid">
        <RevenueCard m={m} lead={lead} />
        <FunnelCard m={m} lead={lead} />
        <WinLossCard m={m} />
        <SourcesCard m={m} />
        <LeaderboardCard m={m} owner={owner} lead={lead} />
        <RecentDeals m={m} />
        <TasksCard />
        <ActivityMix m={m} />
        <RegionsCard m={m} lead={lead} />
        <SatisfactionCard m={m} lead={lead} />
      </div>
    </section>
  )
}
