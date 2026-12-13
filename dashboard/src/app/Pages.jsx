import { useMemo, useState } from 'react'
import Icon from '../components/Icon'
import { CountUp, Empty, PageHead, Segmented } from '../components/ui'
import { useApp } from '../lib/store'
import { monthOf, shortDate, usd } from '../lib/format'
import { useCrm } from './store'
import { Face, Flag } from './Marks'
import { MeetingGrid } from './Widgets'
import { SLOTS, TEAM } from './data'

const STATUS = {
  active: { label: 'Active', tone: 'orange' },
  review: { label: 'In review', tone: 'amber' },
  done: { label: 'Done', tone: 'green' },
  lead: { label: 'Lead', tone: 'blue' },
  paused: { label: 'Paused', tone: '' },
  draft: { label: 'Draft', tone: '' },
  sent: { label: 'Sent', tone: 'amber' },
  accepted: { label: 'Accepted', tone: 'green' },
  declined: { label: 'Declined', tone: 'red' },
}

function Pill({ status }) {
  const s = STATUS[status] ?? { label: status, tone: '' }
  return <span className={`fx-pill ${s.tone}`}>{s.label}</span>
}

/* ---------------- Projects ---------------- */
export function FxProjects() {
  const { booting } = useApp()
  const { projects, bumpProject: bump } = useCrm()
  const [filter, setFilter] = useState('all')
  const lead = booting ? 900 : 250
  const list = projects.filter((p) => filter === 'all' || p.status === filter)
  const count = (s) => projects.filter((p) => p.status === s).length

  return (
    <>
      <PageHead title="Projects" sub={`${projects.length} projects · ${usd(projects.reduce((s, p) => s + p.budget, 0))} total budget`}>
        <Segmented
          value={filter}
          onChange={setFilter}
          items={[
            { key: 'all', label: 'All', count: projects.length },
            { key: 'active', label: 'Active', count: count('active') },
            { key: 'review', label: 'In review', count: count('review') },
            { key: 'done', label: 'Done', count: count('done') },
          ]}
        />
      </PageHead>
      <div className="fx-proj-grid" key={filter}>
        {list.map((p, i) => (
          <section key={p.id} className="card fx-card fx-project" style={{ '--d': `${i * 70}ms` }}>
            <header className="fx-card-head rv" style={{ '--i': 0 }}>
              <div>
                <h2 className="fx-title sm">{p.name}</h2>
                <small className="fx-muted">{p.client}</small>
              </div>
              <Pill status={p.status} />
            </header>
            <div className="fx-proj-nums rv" style={{ '--i': 1 }}>
              <span>
                <small>Budget</small>
                <b>{usd(p.budget)}</b>
              </span>
              <span>
                <small>Due</small>
                <b>{shortDate(p.due)}</b>
              </span>
              <span>
                <small>Progress</small>
                <b>
                  <CountUp value={p.progress} format={(n) => `${Math.round(n)}%`} delay={lead + i * 70} duration={1000} />
                </b>
              </span>
            </div>
            <span className="fx-track rv" style={{ '--i': 2 }}>
              <i style={{ width: `${p.progress}%`, '--delay': `${lead + 200 + i * 70}ms` }} />
            </span>
            <footer className="fx-proj-foot rv" style={{ '--i': 3 }}>
              <span className="fx-faces">
                {p.team.map((t) => (
                  <Face key={t} id={t} size={34} />
                ))}
              </span>
              <button type="button" className="btn tiny solid" onClick={() => bump(p)} disabled={p.progress >= 100}>
                {p.progress >= 100 ? 'Delivered' : '+10% progress'}
              </button>
            </footer>
          </section>
        ))}
      </div>
    </>
  )
}

/* ---------------- Clients ---------------- */
export function FxClients() {
  const { clients } = useCrm()
  const [q, setQ] = useState('')
  const [sort, setSort] = useState({ key: 'value', dir: -1 })
  const rows = useMemo(() => {
    const t = q.trim().toLowerCase()
    return clients
      .filter((c) => !t || `${c.name} ${c.contact}`.toLowerCase().includes(t))
      .sort((a, b) => (a[sort.key] > b[sort.key] ? 1 : -1) * sort.dir)
  }, [clients, q, sort])
  const by = (key) => setSort((s) => ({ key, dir: s.key === key ? -s.dir : -1 }))
  const arrow = (key) => (sort.key === key ? <Icon name={sort.dir < 0 ? 'arrowDown' : 'arrowUp'} size={12} stroke={2.2} /> : null)

  return (
    <>
      <PageHead title="Clients" sub={`${clients.length} clients in ${new Set(clients.map((c) => c.country)).size} countries`}>
        <label className="fx-input">
          <Icon name="search" size={18} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search clients" aria-label="Search clients" />
        </label>
      </PageHead>
      <section className="card fx-card fx-table-card" style={{ '--d': '0ms' }}>
        <div className="fx-table">
          <div className="fx-tr th">
            <button type="button" onClick={() => by('name')}>
              Client {arrow('name')}
            </button>
            <span>Country</span>
            <button type="button" onClick={() => by('deals')}>
              Deals {arrow('deals')}
            </button>
            <button type="button" onClick={() => by('value')}>
              Value {arrow('value')}
            </button>
            <span>Status</span>
          </div>
          {rows.map((c, i) => (
            <div key={c.id} className="fx-tr" style={{ '--r': i }}>
              <span className="fx-client">
                <i style={{ '--hue': (c.name.charCodeAt(0) * 37) % 360 }}>{c.name[0]}</i>
                <span>
                  <strong>{c.name}</strong>
                  <small>{c.contact}</small>
                </span>
              </span>
              <span className="fx-country-cell">
                <Flag code={c.country} size={22} />
                {c.country.toUpperCase()}
              </span>
              <span className="mono">{c.deals}</span>
              <span className="mono">{usd(c.value)}</span>
              <span>
                <Pill status={c.status} />
              </span>
            </div>
          ))}
        </div>
        {rows.length === 0 ? <Empty title="No clients found" body={`Nothing matches “${q}”.`} /> : null}
      </section>
    </>
  )
}

/* ---------------- Quotes ---------------- */
export function FxQuotes() {
  const { toast, booting } = useApp()
  const { quotes, setQuotes, openFx, log } = useCrm()
  const lead = booting ? 900 : 250
  const total = quotes.reduce((s, x) => s + x.amount, 0)
  const won = quotes.filter((x) => x.status === 'accepted').reduce((s, x) => s + x.amount, 0)
  const open = quotes.filter((x) => x.status === 'sent' || x.status === 'draft').reduce((s, x) => s + x.amount, 0)

  const move = (q, status) => {
    setQuotes((list) => list.map((x) => (x.id === q.id ? { ...x, status } : x)))
    log(status === 'sent' ? { icon: 'send', text: `sent quote ${q.id} to ${q.client}` } : { icon: 'check', tone: 'green', text: `won quote ${q.id} from ${q.client}` })
    toast(status === 'sent' ? 'Quote sent' : 'Marked as accepted', `${q.id} · ${q.client}`, { icon: status === 'sent' ? 'send' : 'check' })
  }

  return (
    <>
      <PageHead title="Quotes" sub="Create, send and track every proposal.">
        <button type="button" className="btn solid lg" onClick={() => openFx('quote')}>
          <Icon name="plusCircle" size={18} />
          Create New
        </button>
      </PageHead>
      <div className="fx-kpis">
        {[
          { label: 'Total quoted', value: total, tone: 'orange' },
          { label: 'Accepted', value: won },
          { label: 'Waiting on client', value: open },
        ].map((k, i) => (
          <section key={k.label} className={`card fx-card fx-kpi ${k.tone ?? ''}`} style={{ '--d': `${i * 80}ms` }}>
            <span className="rv" style={{ '--i': 0 }}>
              {k.label}
            </span>
            <strong className="rv" style={{ '--i': 1 }}>
              <CountUp value={k.value} format={usd} delay={lead + i * 80} />
            </strong>
          </section>
        ))}
      </div>
      <section className="card fx-card fx-table-card" style={{ '--d': '240ms' }}>
        <div className="fx-table quotes">
          <div className="fx-tr th">
            <span>Quote</span>
            <span>Client</span>
            <span>Date</span>
            <span>Amount</span>
            <span>Status</span>
            <span />
          </div>
          {quotes.map((q, i) => (
            <div key={q.id} className="fx-tr" style={{ '--r': i }}>
              <span className="fx-client">
                <span>
                  <strong>{q.title}</strong>
                  <small>{q.id}</small>
                </span>
              </span>
              <span>{q.client}</span>
              <span className="fx-muted">{shortDate(q.date)}</span>
              <span className="mono">{usd(q.amount)}</span>
              <span>
                <Pill status={q.status} />
              </span>
              <span className="fx-row-act">
                {q.status === 'draft' ? (
                  <button type="button" className="btn tiny" onClick={() => move(q, 'sent')}>
                    Send
                  </button>
                ) : q.status === 'sent' ? (
                  <button type="button" className="btn tiny solid" onClick={() => move(q, 'accepted')}>
                    Accept
                  </button>
                ) : null}
              </span>
            </div>
          ))}
        </div>
      </section>
    </>
  )
}

/* ---------------- Meetings ---------------- */
export function FxMeetings() {
  const { meetings, setMeetings, openFx } = useCrm()
  const { toast } = useApp()
  const [shift, setShift] = useState(0)
  const sorted = [...meetings].sort((a, b) => a.day - b.day || SLOTS.findIndex((s) => s.id === a.slot) - SLOTS.findIndex((s) => s.id === b.slot))
  const when = (m) => {
    const d = new Date()
    d.setDate(d.getDate() + m.day)
    return `${m.day === 0 ? 'Today' : m.day === 1 ? 'Tomorrow' : shortDate(d)} · ${SLOTS.find((s) => s.id === m.slot)?.label}`
  }

  return (
    <>
      <PageHead title="Meeting Schedule" sub={`${meetings.filter((m) => m.day >= 0).length} upcoming meetings`}>
        <button type="button" className="btn solid lg" onClick={() => openFx('meeting', { day: 0, slot: 's8' })}>
          <Icon name="plus" size={18} />
          New meeting
        </button>
      </PageHead>
      <section className="card fx-card fx-meetings big" style={{ '--d': '0ms' }}>
        <header className="fx-card-head">
          <h2 className="fx-title rv" style={{ '--i': 0 }}>
            {monthOf(shift)}
          </h2>
        </header>
        <MeetingGrid shift={shift} setShift={setShift} />
      </section>
      <section className="card fx-card fx-agenda" style={{ '--d': '120ms' }}>
        <h2 className="fx-title rv" style={{ '--i': 0 }}>
          Agenda
        </h2>
        {sorted.map((m, i) => (
          <div key={m.id} className={`fx-agenda-row ${m.day < 0 ? 'past' : ''}`} style={{ '--r': i }}>
            <span className="fx-agenda-dot" />
            <span className="fx-agenda-body">
              <strong>{m.title}</strong>
              <small>
                {when(m)} · {m.project}
              </small>
            </span>
            <span className="fx-faces">
              {m.people.map((p) => (
                <Face key={p} id={p} size={30} />
              ))}
            </span>
            <button
              type="button"
              className="fx-round soft sm"
              onClick={() => {
                setMeetings((list) => list.filter((x) => x.id !== m.id))
                toast('Meeting cancelled', m.title, { icon: 'trash' })
              }}
              aria-label={`Cancel ${m.title}`}
            >
              <Icon name="close" size={15} stroke={2} />
            </button>
          </div>
        ))}
      </section>
    </>
  )
}

/* ---------------- Notes ---------------- */
export function FxNotes() {
  const { notes, setNotes, openFx } = useCrm()
  const { toast } = useApp()
  const list = [...notes].sort((a, b) => Number(b.pinned) - Number(a.pinned))

  return (
    <>
      <PageHead title="Notes" sub={`${notes.length} notes · written by ${TEAM.me.name.split(' ')[0]} and team`}>
        <button type="button" className="btn solid lg" onClick={() => openFx('note')}>
          <Icon name="plus" size={18} />
          New note
        </button>
      </PageHead>
      <div className="fx-notes-grid">
        {list.map((n, i) => (
          <section key={n.id} className={`card fx-card fx-note-card ${n.pinned ? 'pinned' : ''}`} style={{ '--d': `${i * 60}ms` }}>
            <div className="fx-note-top rv" style={{ '--i': 0 }}>
              <span className="fx-chip">
                <Icon name="clock" size={13} />
                {n.ago}
              </span>
              <span className="fx-note-acts">
                <button
                  type="button"
                  className={`fx-round soft sm ${n.pinned ? 'on' : ''}`}
                  onClick={() => setNotes((all) => all.map((x) => (x.id === n.id ? { ...x, pinned: !x.pinned } : x)))}
                  aria-label={n.pinned ? 'Unpin' : 'Pin'}
                >
                  <Icon name="pin" size={15} />
                </button>
                <button
                  type="button"
                  className="fx-round soft sm"
                  onClick={() => {
                    setNotes((all) => all.filter((x) => x.id !== n.id))
                    toast('Note deleted', n.title, { icon: 'trash' })
                  }}
                  aria-label="Delete note"
                >
                  <Icon name="trash" size={15} />
                </button>
              </span>
            </div>
            <strong className="rv" style={{ '--i': 1 }}>
              {n.title}
            </strong>
            <p className="rv" style={{ '--i': 2 }}>
              {n.body}
            </p>
            <span className="fx-proj rv" style={{ '--i': 3 }}>
              <i />
              {n.project}
            </span>
          </section>
        ))}
      </div>
      {notes.length === 0 ? <Empty icon="doc" title="No notes yet" body="Capture ideas from your next meeting." /> : null}
    </>
  )
}
