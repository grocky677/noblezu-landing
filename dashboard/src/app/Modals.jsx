import { useState } from 'react'
import { Modal } from '../components/ui'
import { useApp } from '../lib/store'
import { uid } from '../lib/format'
import { useCrm } from './store'
import { SLOTS, TEAM } from './data'
import { COMPANIES, OPEN_STAGES, OWNERS, SOURCES, TASK_TYPES, stageOf } from './crm'

export function QuoteModal({ open, onClose }) {
  if (!open) return null
  return <QuoteForm onClose={onClose} />
}

function QuoteForm({ onClose }) {
  const { clients, addQuote } = useCrm()
  const [client, setClient] = useState(clients[0].name)
  const [title, setTitle] = useState('')
  const [amount, setAmount] = useState('')
  const value = Number(amount)
  const ok = title.trim().length > 1 && value > 0

  const save = (e) => {
    e.preventDefault()
    if (!ok) return
    addQuote({ client, title: title.trim(), amount: value })
    onClose()
  }

  return (
    <Modal open onClose={onClose} title="Create a quote" sub="It starts as a draft — send it when you’re ready." width={460}>
      <form className="form" onSubmit={save}>
        <label className="field">
          <span>Client</span>
          <select value={client} onChange={(e) => setClient(e.target.value)}>
            {clients.map((c) => (
              <option key={c.id}>{c.name}</option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>What’s it for?</span>
          <input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Landing page redesign" />
        </label>
        <label className="field">
          <span>Amount (USD)</span>
          <input inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d]/g, ''))} placeholder="12000" />
        </label>
        <div className="row-btns">
          <button type="button" className="btn lg" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn solid lg" disabled={!ok}>
            Create quote
          </button>
        </div>
      </form>
    </Modal>
  )
}

export function NoteModal({ open, onClose }) {
  if (!open) return null
  return <NoteForm onClose={onClose} />
}

function NoteForm({ onClose }) {
  const { toast } = useApp()
  const { setNotes, projects, log } = useCrm()
  const [title, setTitle] = useState('')
  const [project, setProject] = useState(projects[0].name)
  const [body, setBody] = useState('')
  const ok = title.trim().length > 1

  const save = (e) => {
    e.preventDefault()
    if (!ok) return
    setNotes((list) => [{ id: uid(), title: title.trim(), project, body: body.trim(), ago: 'Just now', pinned: false }, ...list])
    log({ icon: 'doc', tone: '', text: `wrote “${title.trim()}” for ${project}` })
    toast('Note saved', title.trim(), { icon: 'doc' })
    onClose()
  }

  return (
    <Modal open onClose={onClose} title="New meeting note" width={480}>
      <form className="form" onSubmit={save}>
        <label className="field">
          <span>Title</span>
          <input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Sprint planning" />
        </label>
        <label className="field">
          <span>Project</span>
          <select value={project} onChange={(e) => setProject(e.target.value)}>
            {projects.map((p) => (
              <option key={p.id}>{p.name}</option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Notes</span>
          <textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder="Decisions, owners, next steps…" />
        </label>
        <div className="row-btns">
          <button type="button" className="btn lg" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn solid lg" disabled={!ok}>
            Save note
          </button>
        </div>
      </form>
    </Modal>
  )
}

const DAY_OPTIONS = [-1, 0, 1, 2, 3, 4, 5, 6]

export function MeetingModal({ open, payload, onClose }) {
  if (!open) return null
  return <MeetingForm payload={payload} onClose={onClose} />
}

function MeetingForm({ payload, onClose }) {
  const { toast } = useApp()
  const { meetings, setMeetings, projects, log } = useCrm()
  const [title, setTitle] = useState('')
  const [project, setProject] = useState(projects[0].name)
  const [day, setDay] = useState(payload?.day ?? 0)
  const [slot, setSlot] = useState(payload?.slot ?? 's8')
  const taken = meetings.some((m) => m.day === day && m.slot === slot)
  const ok = title.trim().length > 1 && !taken

  const label = (o) => {
    const d = new Date()
    d.setDate(d.getDate() + o)
    return `${o === 0 ? 'Today · ' : o === 1 ? 'Tomorrow · ' : ''}${d.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric', month: 'short' })}`
  }
  const days = DAY_OPTIONS.includes(day) ? DAY_OPTIONS : [...DAY_OPTIONS, day].sort((a, b) => a - b)

  const save = (e) => {
    e.preventDefault()
    if (!ok) return
    setMeetings((list) => [...list, { id: uid(), day, slot, title: title.trim(), project, people: ['ava', 'leo'], extra: 0 }])
    log({ icon: 'calendar', tone: 'blue', text: `booked “${title.trim()}” for ${project}` })
    toast('Meeting booked', `${title.trim()} · ${label(day)}`, { icon: 'calendar' })
    onClose()
  }

  return (
    <Modal open onClose={onClose} title="Book a meeting" sub="Invites go out with a Google Meet link." width={460}>
      <form className="form" onSubmit={save}>
        <label className="field">
          <span>Title</span>
          <input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Weekly sync" />
        </label>
        <label className="field">
          <span>Project</span>
          <select value={project} onChange={(e) => setProject(e.target.value)}>
            {projects.map((p) => (
              <option key={p.id}>{p.name}</option>
            ))}
          </select>
        </label>
        <div className="field-row">
          <label className="field">
            <span>Day</span>
            <select value={day} onChange={(e) => setDay(Number(e.target.value))}>
              {days.map((o) => (
                <option key={o} value={o}>
                  {label(o)}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Time</span>
            <select value={slot} onChange={(e) => setSlot(e.target.value)}>
              {SLOTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
        </div>
        {taken ? <small className="fx-warn">That slot is already booked — pick another time.</small> : null}
        <div className="row-btns">
          <button type="button" className="btn lg" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn solid lg" disabled={!ok}>
            Book meeting
          </button>
        </div>
      </form>
    </Modal>
  )
}

const ownerName = (o) => (o === 'me' ? `${TEAM.me.name} (you)` : TEAM[o].name)

/* ---------------- CRM: new deal ---------------- */
export function DealModal({ open, onClose }) {
  if (!open) return null
  return <DealForm onClose={onClose} />
}

function DealForm({ onClose }) {
  const { addDeal } = useCrm()
  const [company, setCompany] = useState(COMPANIES[0].name)
  const [title, setTitle] = useState('')
  const [value, setValue] = useState('')
  const [stage, setStage] = useState('lead')
  const [owner, setOwner] = useState('me')
  const [source, setSource] = useState('website')
  const [days, setDays] = useState(30)
  const amount = Number(value)
  const ok = title.trim().length > 1 && amount > 0

  const save = (e) => {
    e.preventDefault()
    if (!ok) return
    addDeal({ company, title: title.trim(), value: amount, stage, owner, source, expected: days })
    onClose()
  }

  return (
    <Modal open onClose={onClose} title="New deal" sub="It lands on the pipeline board and in every dashboard chart." width={520}>
      <form className="form" onSubmit={save}>
        <div className="field-row">
          <label className="field">
            <span>Company</span>
            <select value={company} onChange={(e) => setCompany(e.target.value)}>
              {COMPANIES.map((c) => (
                <option key={c.name}>{c.name}</option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Value (USD)</span>
            <input inputMode="numeric" value={value} onChange={(e) => setValue(e.target.value.replace(/[^\d]/g, ''))} placeholder="24000" />
          </label>
        </div>
        <label className="field">
          <span>Deal name</span>
          <input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Annual licence" />
        </label>
        <div className="field-row">
          <label className="field">
            <span>Stage</span>
            <select value={stage} onChange={(e) => setStage(e.target.value)}>
              {OPEN_STAGES.map((s) => (
                <option key={s} value={s}>
                  {stageOf(s).label}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Expected close</span>
            <select value={days} onChange={(e) => setDays(Number(e.target.value))}>
              {[7, 14, 30, 60, 90].map((d) => (
                <option key={d} value={d}>
                  In {d} days
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="field-row">
          <label className="field">
            <span>Owner</span>
            <select value={owner} onChange={(e) => setOwner(e.target.value)}>
              {OWNERS.map((o) => (
                <option key={o} value={o}>
                  {ownerName(o)}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Source</span>
            <select value={source} onChange={(e) => setSource(e.target.value)}>
              {SOURCES.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="row-btns">
          <button type="button" className="btn lg" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn solid lg" disabled={!ok}>
            Create deal
          </button>
        </div>
      </form>
    </Modal>
  )
}

/* ---------------- CRM: new lead ---------------- */
export function LeadModal({ open, onClose }) {
  if (!open) return null
  return <LeadForm onClose={onClose} />
}

function LeadForm({ onClose }) {
  const { addLead } = useCrm()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [company, setCompany] = useState('')
  const [source, setSource] = useState('website')
  const [owner, setOwner] = useState('me')
  const [value, setValue] = useState('')
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
  const ok = name.trim().length > 1 && company.trim().length > 1 && emailOk

  const save = (e) => {
    e.preventDefault()
    if (!ok) return
    addLead({ name: name.trim(), email: email.trim(), company: company.trim(), source, owner, value: Number(value) || 5000 })
    onClose()
  }

  return (
    <Modal open onClose={onClose} title="Add a lead" sub="New leads start with a score from their source and are assigned to an owner." width={500}>
      <form className="form" onSubmit={save}>
        <div className="field-row">
          <label className="field">
            <span>Full name</span>
            <input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Maya Patel" />
          </label>
          <label className="field">
            <span>Company</span>
            <input value={company} onChange={(e) => setCompany(e.target.value)} placeholder="e.g. Orchid Labs" />
          </label>
        </div>
        <label className="field">
          <span>Email</span>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="maya@orchidlabs.com" />
          {email && !emailOk ? <small className="err">That doesn’t look like an email address yet.</small> : null}
        </label>
        <div className="field-row">
          <label className="field">
            <span>Source</span>
            <select value={source} onChange={(e) => setSource(e.target.value)}>
              {SOURCES.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Owner</span>
            <select value={owner} onChange={(e) => setOwner(e.target.value)}>
              {OWNERS.map((o) => (
                <option key={o} value={o}>
                  {ownerName(o)}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className="field">
          <span>Estimated value (USD, optional)</span>
          <input inputMode="numeric" value={value} onChange={(e) => setValue(e.target.value.replace(/[^\d]/g, ''))} placeholder="15000" />
        </label>
        <div className="row-btns">
          <button type="button" className="btn lg" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn solid lg" disabled={!ok}>
            Add lead
          </button>
        </div>
      </form>
    </Modal>
  )
}

/* ---------------- CRM: new task ---------------- */
export function TaskModal({ open, onClose }) {
  if (!open) return null
  return <TaskForm onClose={onClose} />
}

function TaskForm({ onClose }) {
  const { addTask } = useCrm()
  const [title, setTitle] = useState('')
  const [type, setType] = useState('call')
  const [company, setCompany] = useState(COMPANIES[0].name)
  const [due, setDue] = useState(0)
  const [priority, setPriority] = useState('medium')
  const [owner, setOwner] = useState('me')
  const ok = title.trim().length > 1

  const save = (e) => {
    e.preventDefault()
    if (!ok) return
    addTask({ title: title.trim(), type, company, due, priority, owner })
    onClose()
  }

  return (
    <Modal open onClose={onClose} title="New task" sub="Follow-ups show up on the dashboard until they’re done." width={500}>
      <form className="form" onSubmit={save}>
        <label className="field">
          <span>What needs doing?</span>
          <input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Call to confirm the order" />
        </label>
        <div className="field-row">
          <label className="field">
            <span>Type</span>
            <select value={type} onChange={(e) => setType(e.target.value)}>
              {TASK_TYPES.map((t) => (
                <option key={t.key} value={t.key}>
                  {t.label}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Company</span>
            <select value={company} onChange={(e) => setCompany(e.target.value)}>
              {['Internal', ...COMPANIES.map((c) => c.name)].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
        </div>
        <div className="field-row">
          <label className="field">
            <span>Due</span>
            <select value={due} onChange={(e) => setDue(Number(e.target.value))}>
              {[0, 1, 2, 3, 7, 14].map((d) => (
                <option key={d} value={d}>
                  {d === 0 ? 'Today' : d === 1 ? 'Tomorrow' : `In ${d} days`}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Priority</span>
            <select value={priority} onChange={(e) => setPriority(e.target.value)}>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </label>
        </div>
        <label className="field">
          <span>Owner</span>
          <select value={owner} onChange={(e) => setOwner(e.target.value)}>
            {OWNERS.map((o) => (
              <option key={o} value={o}>
                {ownerName(o)}
              </option>
            ))}
          </select>
        </label>
        <div className="row-btns">
          <button type="button" className="btn lg" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn solid lg" disabled={!ok}>
            Add task
          </button>
        </div>
      </form>
    </Modal>
  )
}
