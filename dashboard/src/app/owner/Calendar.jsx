import { useMemo, useState } from 'react'
import { PageHead, Modal } from '../../components/ui'
import { useCrm } from '../store'
import { dayTitle, weekDays } from '../ownerData'
import { Tag } from './bits'

const TONE = {
  'En route': 'live',
  Scheduled: 'sent',
  Booked: 'booked',
  Done: 'booked',
}

export default function Calendar() {
  const { bookings } = useCrm()
  const [mode, setMode] = useState('week')
  const [anchor, setAnchor] = useState(() => new Date())
  const [offset, setOffset] = useState(0)
  const [openId, setOpenId] = useState(null)
  const days = useMemo(() => weekDays(anchor), [anchor])
  const selected = bookings.find((job) => job.id === openId) ?? null
  const agendaOffset = mode === 'day' ? offset : days.some((day) => day.offset === offset) ? offset : (days.find((day) => day.offset === 0)?.offset ?? days[0].offset)
  const agendaJobs = bookings.filter((job) => job.day === agendaOffset).slice().sort((a, b) => a.sort - b.sort)

  const shiftWeek = (dir) => {
    setAnchor((current) => {
      const next = new Date(current)
      next.setDate(next.getDate() + dir * 7)
      return next
    })
  }

  const jobsFor = (dayOffset) => bookings.filter((job) => job.day === dayOffset).slice().sort((a, b) => a.sort - b.sort)

  return (
    <div className="owner-page">
      <PageHead title="Calendar" sub="Booked jobs and service visits across the trades." />
      <section className={`card owner-cal ${mode}`}>
        <header className="owner-cal-bar">
          <div className="owner-filters" role="tablist" aria-label="Calendar view">
            <button type="button" role="tab" aria-selected={mode === 'week'} className={mode === 'week' ? 'on' : ''} onClick={() => setMode('week')}>
              Week
            </button>
            <button type="button" role="tab" aria-selected={mode === 'day'} className={mode === 'day' ? 'on' : ''} onClick={() => setMode('day')}>
              Day
            </button>
          </div>
          <div className="owner-cal-nav">
            <button type="button" className="btn" onClick={() => (mode === 'week' ? shiftWeek(-1) : setOffset((value) => value - 1))}>
              Previous
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => {
                setAnchor(new Date())
                setOffset(0)
              }}
            >
              Today
            </button>
            <button type="button" className="btn" onClick={() => (mode === 'week' ? shiftWeek(1) : setOffset((value) => value + 1))}>
              Next
            </button>
          </div>
        </header>

        <div className="owner-week">
          {days.map((day) => (
            <div key={day.offset} className={`owner-day ${day.offset === 0 ? 'today' : ''}`}>
              <button
                type="button"
                className="owner-dayhead"
                onClick={() => {
                  setOffset(day.offset)
                  setMode('day')
                }}
              >
                <span>{day.label}</span>
                <strong>{day.num}</strong>
              </button>
              <div className="owner-dayjobs">
                {jobsFor(day.offset).map((job) => (
                  <button key={job.id} type="button" className="owner-job" onClick={() => setOpenId(job.id)}>
                    <time>{job.time}</time>
                    <strong>{job.homeowner}</strong>
                    <span>
                      {job.trade} · {job.service}
                    </span>
                  </button>
                ))}
                {!jobsFor(day.offset).length ? <p className="owner-quiet">Open</p> : null}
              </div>
            </div>
          ))}
        </div>

        <div className="owner-agenda">
          <div className="owner-daystrip" aria-label="Days">
            {(mode === 'week' ? days : [offset - 1, offset, offset + 1].map((value) => ({ offset: value, label: dayTitle(value), num: '' }))).map((day) => (
              <button key={day.offset} type="button" className={day.offset === agendaOffset ? 'on' : ''} onClick={() => setOffset(day.offset)}>
                <span>{mode === 'week' ? day.label : dayTitle(day.offset).split(',')[0]}</span>
                {mode === 'week' ? <strong>{day.num}</strong> : null}
              </button>
            ))}
          </div>
          <h2>{dayTitle(agendaOffset)}</h2>
          <ul className="owner-agenda-list">
            {agendaJobs.map((job) => (
              <li key={job.id}>
                <button type="button" className="owner-agenda-hit" onClick={() => setOpenId(job.id)}>
                  <time>{job.time}</time>
                  <div>
                    <strong>{job.homeowner}</strong>
                    <p>
                      {job.trade} · {job.service}
                    </p>
                  </div>
                  <Tag tone={TONE[job.status] || ''}>{job.status}</Tag>
                </button>
              </li>
            ))}
            {!agendaJobs.length ? <li className="owner-quiet">No visits this day.</li> : null}
          </ul>
        </div>
      </section>

      <Modal open={Boolean(selected)} onClose={() => setOpenId(null)} title={selected?.homeowner ?? 'Visit'} sub={selected ? `${selected.trade} · ${selected.service}` : ''} width="min(440px, 100%)">
        {selected ? (
          <dl className="owner-detail">
            <div>
              <dt>When</dt>
              <dd>
                {dayTitle(selected.day)} · {selected.time}
              </dd>
            </div>
            <div>
              <dt>Status</dt>
              <dd>{selected.status}</dd>
            </div>
            <div>
              <dt>Address</dt>
              <dd>{selected.address}</dd>
            </div>
            <div>
              <dt>Notes</dt>
              <dd>{selected.notes}</dd>
            </div>
          </dl>
        ) : null}
      </Modal>
    </div>
  )
}
