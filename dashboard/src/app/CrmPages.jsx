import { useMemo, useState } from 'react'
import Icon from '../components/Icon'
import { CountUp, Dropdown, Empty, PageHead, Segmented } from '../components/ui'
import { useApp } from '../lib/store'
import { usd } from '../lib/format'
import { useCrm } from './store'
import { Face, Flag } from './Marks'
import { SegmentBar } from './Charts'
import { money } from '../lib/numbers'
import { LEAD_STATUS, OPEN_STAGES, OWNERS, STAGES, TASK_TYPES, dayLabel, dueTone, isOpen, sourceOf, stageIndex, stageOf, taskTypeOf } from './crm'
import { TEAM } from './data'
import { StagePill, TaskCheck } from './Overview'

const sum = (xs) => xs.reduce((a, v) => a + v, 0)
const ownerOptions = () => [{ key: 'all', label: 'Everyone' }, ...OWNERS.map((o) => ({ key: o, label: o === 'me' ? 'You' : TEAM[o].name }))]
const STAGE_COLOR = { lead: 'var(--o1)', qualified: 'var(--o2)', proposal: 'var(--o3)', negotiation: 'var(--o4)', won: 'var(--green)', lost: 'var(--red)' }

/* ================================================================
   Pipeline — a kanban board of every open deal plus the last 30 days
   of wins and losses. Drag a card to another column, or use the
   arrow buttons on the card (keyboard and touch friendly).
   ================================================================ */
function DealCard({ d, i, dragging, onDragStart, onDragEnd, onMove }) {
  const idx = stageIndex(d.stage)
  const open = isOpen(d)
  const back = open ? (idx > 0 ? OPEN_STAGES[idx - 1] : null) : 'negotiation'
  const next = open ? STAGES[idx + 1].key : null
  return (
    <article
      className={`crm-dcard ${dragging ? 'dragging' : ''} ${d.stage}`}
      style={{ '--r': i }}
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData('text/plain', d.id)
        e.dataTransfer.effectAllowed = 'move'
        onDragStart(d.id)
      }}
      onDragEnd={onDragEnd}
      aria-label={`${d.company}, ${d.title}, ${usd(d.value)}, ${stageOf(d.stage).label}`}
    >
      <div className="crm-dcard-top">
        <Flag code={d.country} size={30} />
        <span>
          <strong>{d.company}</strong>
          <small>
            {d.title} · {d.id}
          </small>
        </span>
        <Icon name="grip" size={16} stroke={2.6} className="crm-grip" />
      </div>
      <div className="crm-dcard-mid">
        <b>{usd(d.value)}</b>
        {open ? <span className="fx-pill">{stageOf(d.stage).prob}% likely</span> : <StagePill stage={d.stage} />}
      </div>
      <div className="crm-dcard-foot">
        <Face id={d.owner} size={26} />
        <small>{d.closed != null ? `Closed ${dayLabel(d.closed)}` : `Close ${dayLabel(d.expected)}`}</small>
        <span className="crm-moves">
          {back ? (
            <button type="button" onClick={() => onMove(d, back)} aria-label={`Move to ${stageOf(back).label}`} title={open ? `Back to ${stageOf(back).label}` : 'Reopen'}>
              <Icon name={open ? 'chevLeft' : 'replay'} size={14} stroke={2.2} />
            </button>
          ) : null}
          {open ? (
            <button type="button" className="lose" onClick={() => onMove(d, 'lost')} aria-label="Mark as lost" title="Mark as lost">
              <Icon name="close" size={13} stroke={2.2} />
            </button>
          ) : null}
          {next ? (
            <button type="button" className={next === 'won' ? 'win' : ''} onClick={() => onMove(d, next)} aria-label={`Move to ${stageOf(next).label}`} title={next === 'won' ? 'Mark as won' : `Move to ${stageOf(next).label}`}>
              <Icon name={next === 'won' ? 'check' : 'chevRight'} size={14} stroke={2.2} />
            </button>
          ) : null}
        </span>
      </div>
    </article>
  )
}

export function FxPipeline() {
  const { deals, moveDeal, openFx } = useCrm()
  const [owner, setOwner] = useState('all')
  const [q, setQ] = useState('')
  const [drag, setDrag] = useState(null)
  const [over, setOver] = useState(null)

  const t = q.trim().toLowerCase()
  const visible = deals.filter(
    (d) => (owner === 'all' || d.owner === owner) && (isOpen(d) || (d.closed != null && d.closed >= -30)) && (!t || `${d.company} ${d.title} ${d.id}`.toLowerCase().includes(t)),
  )
  const open = visible.filter(isOpen)
  const openValue = sum(open.map((d) => d.value))
  const weighted = sum(open.map((d) => (d.value * stageOf(d.stage).prob) / 100))
  const cols = STAGES.map((s) => {
    const items = visible.filter((d) => d.stage === s.key).sort((a, b) => b.value - a.value)
    return { ...s, items, total: sum(items.map((d) => d.value)) }
  })

  const drop = (e, stage) => {
    e.preventDefault()
    const d = deals.find((x) => x.id === e.dataTransfer.getData('text/plain'))
    if (d && d.stage !== stage) moveDeal(d, stage)
    setOver(null)
    setDrag(null)
  }

  return (
    <>
      <PageHead title="Pipeline" sub={`${open.length} open deals · ${usd(openValue)} in play · ${usd(weighted)} weighted forecast`}>
        <label className="fx-input">
          <Icon name="search" size={18} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search deals" aria-label="Search deals" />
        </label>
        <Dropdown value={owner} options={ownerOptions()} onChange={setOwner} label="Deal owner" />
        <button type="button" className="btn solid lg" onClick={() => openFx('deal')}>
          <Icon name="plus" size={18} />
          New deal
        </button>
      </PageHead>

      <section className="card fx-card crm-pipe-sum" style={{ '--d': '0ms' }}>
        <div className="crm-pipe-sum-head rv" style={{ '--i': 0 }}>
          <strong>Open pipeline by stage</strong>
          <small className="fx-muted">Drag cards between columns, or use the arrows on each card</small>
        </div>
        <SegmentBar parts={cols.filter((c) => OPEN_STAGES.includes(c.key)).map((c, i) => ({ key: c.key, label: c.label, value: c.total, tone: `o${i + 1}` }))} />
        <div className="crm-pipe-legend rv" style={{ '--i': 2 }}>
          {cols
            .filter((c) => OPEN_STAGES.includes(c.key))
            .map((c) => (
              <span key={c.key}>
                <i style={{ '--c': STAGE_COLOR[c.key] }} />
                {c.label}
                <b>{money(c.total)}</b>
              </span>
            ))}
        </div>
      </section>

      <div className="crm-board">
        {cols.map((c, ci) => (
          <section
            key={c.key}
            className={`crm-col ${over === c.key ? 'over' : ''}`}
            style={{ '--d': `${80 + ci * 50}ms`, '--c': STAGE_COLOR[c.key] }}
            onDragOver={(e) => {
              e.preventDefault()
              e.dataTransfer.dropEffect = 'move'
              if (over !== c.key) setOver(c.key)
            }}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget)) setOver((o) => (o === c.key ? null : o))
            }}
            onDrop={(e) => drop(e, c.key)}
            aria-label={`${c.label}: ${c.items.length} deals`}
          >
            <header className="crm-col-head">
              <i />
              <strong>{c.label}</strong>
              <em>{c.items.length}</em>
              <span>{money(c.total)}</span>
            </header>
            <div className="crm-col-body">
              {c.items.map((d, i) => (
                <DealCard key={d.id} d={d} i={i} dragging={drag === d.id} onDragStart={setDrag} onDragEnd={() => (setDrag(null), setOver(null))} onMove={moveDeal} />
              ))}
              {c.items.length === 0 ? <p className="crm-col-empty">{c.key === 'won' || c.key === 'lost' ? 'Nothing closed in the last 30 days' : 'Drop a deal here'}</p> : null}
            </div>
          </section>
        ))}
      </div>
    </>
  )
}

/* ================================================================
   Leads — score, qualify and convert. Converting a lead opens a
   deal in the Qualified column of the pipeline.
   ================================================================ */
const LEAD_TONE = { new: 'blue', contacted: 'amber', qualified: 'orange', unqualified: '', converted: 'green' }
const SOURCE_DOT = { website: 'var(--c1)', referral: 'var(--c2)', linkedin: 'var(--c3)', email: 'var(--c4)', events: 'var(--c5)' }

export function FxLeads() {
  const { booting } = useApp()
  const { leads, advanceLead, openFx } = useCrm()
  const [status, setStatus] = useState('all')
  const [q, setQ] = useState('')
  const [sort, setSort] = useState({ key: 'score', dir: -1 })
  const lead = booting ? 900 : 250

  const rows = useMemo(() => {
    const t = q.trim().toLowerCase()
    return leads
      .filter((l) => status === 'all' || l.status === status)
      .filter((l) => !t || `${l.name} ${l.company} ${l.email}`.toLowerCase().includes(t))
      .sort((a, b) => (a[sort.key] > b[sort.key] ? 1 : a[sort.key] < b[sort.key] ? -1 : 0) * sort.dir)
  }, [leads, status, q, sort])
  const by = (key) => setSort((s) => ({ key, dir: s.key === key ? -s.dir : -1 }))
  const arrow = (key) => (sort.key === key ? <Icon name={sort.dir < 0 ? 'arrowDown' : 'arrowUp'} size={12} stroke={2.2} /> : null)
  const count = (s) => leads.filter((l) => l.status === s).length
  const live = leads.filter((l) => l.status !== 'converted' && l.status !== 'unqualified')
  const hot = live.filter((l) => l.score >= 75).length
  const avg = live.length ? Math.round(sum(live.map((l) => l.score)) / live.length) : 0
  const pipeline = sum(live.map((l) => l.value))

  const ACTION = {
    new: { to: 'contacted', label: 'Mark contacted' },
    contacted: { to: 'qualified', label: 'Qualify' },
    qualified: { to: 'converted', label: 'Convert to deal', solid: true },
  }

  return (
    <>
      <PageHead title="Leads" sub={`${leads.length} leads · ${hot} hot · ${usd(pipeline)} potential value`}>
        <label className="fx-input">
          <Icon name="search" size={18} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search leads" aria-label="Search leads" />
        </label>
        <button type="button" className="btn solid lg" onClick={() => openFx('lead')}>
          <Icon name="plus" size={18} />
          Add lead
        </button>
      </PageHead>

      <div className="fx-kpis crm-four">
        {[
          { label: 'Hot leads (score 75+)', value: hot, tone: 'orange' },
          { label: 'Average lead score', value: avg },
          { label: 'Waiting for first contact', value: count('new') },
          { label: 'Converted to deals', value: count('converted') },
        ].map((k, i) => (
          <section key={k.label} className={`card fx-card fx-kpi ${k.tone ?? ''}`} style={{ '--d': `${i * 60}ms` }}>
            <span className="rv" style={{ '--i': 0 }}>
              {k.label}
            </span>
            <strong className="rv" style={{ '--i': 1 }}>
              <CountUp value={k.value} delay={lead + i * 80} />
            </strong>
          </section>
        ))}
      </div>

      <div className="crm-toolbar">
        <Segmented
          value={status}
          onChange={setStatus}
          items={[{ key: 'all', label: 'All', count: leads.length }, ...LEAD_STATUS.map((s) => ({ key: s.key, label: s.label, count: count(s.key) }))]}
        />
      </div>

      <section className="card fx-card fx-table-card" style={{ '--d': '240ms' }}>
        <div className="fx-table crm-leads">
          <div className="fx-tr th">
            <button type="button" onClick={() => by('name')}>
              Lead {arrow('name')}
            </button>
            <span>Company</span>
            <span>Source</span>
            <button type="button" onClick={() => by('score')}>
              Score {arrow('score')}
            </button>
            <span>Status</span>
            <button type="button" onClick={() => by('value')}>
              Value {arrow('value')}
            </button>
            <button type="button" onClick={() => by('created')}>
              Added {arrow('created')}
            </button>
            <span />
          </div>
          {rows.map((l, i) => {
            const act = ACTION[l.status]
            return (
              <div key={l.id} className="fx-tr" style={{ '--r': i }}>
                <span className="fx-client">
                  <i style={{ '--hue': (l.name.charCodeAt(0) * 37 + l.name.charCodeAt(1) * 11) % 360 }}>
                    {l.name
                      .split(' ')
                      .map((w) => w[0])
                      .join('')}
                  </i>
                  <span>
                    <strong>{l.name}</strong>
                    <small>{l.email}</small>
                  </span>
                </span>
                <span className="fx-country-cell">
                  <Flag code={l.country} size={22} />
                  {l.company}
                </span>
                <span className="crm-src">
                  <i style={{ '--c': SOURCE_DOT[l.source] }} />
                  {sourceOf(l.source).label}
                </span>
                <span className="crm-score" title={`Lead score ${l.score} / 100`}>
                  <span className={`crm-score-track ${l.score >= 75 ? 'hot' : ''}`}>
                    <i style={{ width: `${l.score}%`, '--delay': `${lead + 300 + i * 30}ms` }} />
                  </span>
                  <b>{l.score}</b>
                </span>
                <span>
                  <span className={`fx-pill ${LEAD_TONE[l.status]}`}>{LEAD_STATUS.find((s) => s.key === l.status)?.label}</span>
                </span>
                <span className="mono">{usd(l.value)}</span>
                <span className="crm-owner">
                  <Face id={l.owner} size={24} />
                  <small className="fx-muted">{dayLabel(l.created)}</small>
                </span>
                <span className="fx-row-act">
                  {act ? (
                    <button type="button" className={`btn tiny ${act.solid ? 'solid' : ''}`} onClick={() => advanceLead(l, act.to)}>
                      {act.label}
                    </button>
                  ) : null}
                </span>
              </div>
            )
          })}
        </div>
        {rows.length === 0 ? <Empty icon="users" title="No leads here" body={q ? `Nothing matches “${q}”.` : 'Try another status.'} /> : null}
      </section>
    </>
  )
}

/* ================================================================
   Tasks — calls, emails, meetings and to-dos, grouped by when
   they are due. Ticking one off is logged in Team Activity.
   ================================================================ */
const PRIORITY_TONE = { high: 'red', medium: 'amber', low: '' }

export function FxTasks() {
  const { booting } = useApp()
  const { tasks, setTasks, toggleTask, openFx } = useCrm()
  const { toast } = useApp()
  const [type, setType] = useState('all')
  const lead = booting ? 900 : 250
  const list = tasks.filter((t) => type === 'all' || t.type === type)
  const groups = [
    { key: 'overdue', label: 'Overdue', items: list.filter((t) => !t.done && t.due < 0) },
    { key: 'today', label: 'Today', items: list.filter((t) => !t.done && t.due === 0) },
    { key: 'upcoming', label: 'Upcoming', items: list.filter((t) => !t.done && t.due > 0) },
    { key: 'done', label: 'Completed', items: list.filter((t) => t.done) },
  ].map((g) => ({ ...g, items: [...g.items].sort((a, b) => a.due - b.due) }))
  const done = tasks.filter((t) => t.done).length
  const rate = tasks.length ? Math.round((done / tasks.length) * 100) : 0

  return (
    <>
      <PageHead title="Tasks" sub={`${tasks.length - done} open · ${tasks.filter((t) => !t.done && t.due < 0).length} overdue · ${rate}% done`}>
        <button type="button" className="btn solid lg" onClick={() => openFx('task')}>
          <Icon name="plus" size={18} />
          New task
        </button>
      </PageHead>

      <div className="fx-kpis crm-four">
        {[
          { label: 'Due today', value: tasks.filter((t) => !t.done && t.due === 0).length, tone: 'orange' },
          { label: 'Overdue', value: tasks.filter((t) => !t.done && t.due < 0).length },
          { label: 'Upcoming', value: tasks.filter((t) => !t.done && t.due > 0).length },
          { label: 'Completed', value: done, meter: rate },
        ].map((k, i) => (
          <section key={k.label} className={`card fx-card fx-kpi ${k.tone ?? ''}`} style={{ '--d': `${i * 60}ms` }}>
            <span className="rv" style={{ '--i': 0 }}>
              {k.label}
            </span>
            <strong className="rv" style={{ '--i': 1 }}>
              <CountUp value={k.value} delay={lead + i * 80} />
            </strong>
            {k.meter != null ? (
              <span className="fx-track rv" style={{ '--i': 2 }}>
                <i style={{ width: `${k.meter}%`, '--delay': `${lead + 300}ms` }} />
              </span>
            ) : null}
          </section>
        ))}
      </div>

      <div className="crm-toolbar">
        <Segmented
          value={type}
          onChange={setType}
          items={[{ key: 'all', label: 'All', count: tasks.length }, ...TASK_TYPES.map((t) => ({ key: t.key, label: `${t.label}s`, count: tasks.filter((x) => x.type === t.key).length }))]}
        />
      </div>

      <div className="crm-task-groups">
        {groups.map((g, gi) =>
          g.items.length ? (
            <section key={g.key} className={`card fx-card crm-task-group ${g.key}`} style={{ '--d': `${200 + gi * 70}ms` }}>
              <header className="fx-card-head rv" style={{ '--i': 0 }}>
                <h2 className="fx-title sm">
                  {g.label} <em>{g.items.length}</em>
                </h2>
              </header>
              <ul className="crm-task-list">
                {g.items.map((t, i) => (
                  <li key={t.id} className={`crm-task ${t.done ? 'done' : ''}`} style={{ '--r': i }}>
                    <TaskCheck task={t} onToggle={toggleTask} />
                    <span className="crm-task-ic">
                      <Icon name={taskTypeOf(t.type).icon} size={15} />
                    </span>
                    <span className="crm-task-body">
                      <strong>{t.title}</strong>
                      <small>
                        {taskTypeOf(t.type).label} · {t.company}
                      </small>
                    </span>
                    <span className={`fx-pill ${PRIORITY_TONE[t.priority]}`}>{t.priority}</span>
                    <span className={`fx-pill ${dueTone(t)}`}>{t.due < 0 && !t.done ? `${-t.due}d overdue` : dayLabel(t.due)}</span>
                    <Face id={t.owner} size={28} />
                    <button
                      type="button"
                      className="fx-round soft sm"
                      onClick={() => {
                        setTasks((all) => all.filter((x) => x.id !== t.id))
                        toast('Task deleted', t.title, { icon: 'trash' })
                      }}
                      aria-label={`Delete “${t.title}”`}
                    >
                      <Icon name="trash" size={15} />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ) : null,
        )}
        {list.length === 0 ? <Empty icon="checkSquare" title="No tasks" body="Nothing of this type yet." /> : null}
      </div>
    </>
  )
}
