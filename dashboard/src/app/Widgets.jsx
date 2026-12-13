import { useState } from 'react'
import Icon from '../components/Icon'
import { useApp } from '../lib/store'
import { DAYS } from '../lib/format'
import { useCrm } from './store'
import { Face } from './Marks'
import { SLOTS } from './data'

/* ---------------- Response-time gauge ----------------
   A thick half ring: the orange arc and its rounded cap swing to the
   value, and the black dart points at the cap. */
export function Gauge({ pct }) {
  const theta = Math.max(0.04, Math.min(0.98, pct)) * 180
  const arc = 'M 40 155 A 110 110 0 0 1 260 155'
  return (
    <svg viewBox="0 0 300 172" className="fx-gauge" aria-hidden="true">
      <defs>
        <linearGradient id="fx-gauge-g" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="var(--brand-light)" />
          <stop offset="1" stopColor="var(--brand)" />
        </linearGradient>
        <radialGradient id="fx-gauge-shade" cx="150" cy="155" r="135" gradientUnits="userSpaceOnUse">
          <stop offset=".62" stopColor="var(--fx-track-in)" />
          <stop offset="1" stopColor="var(--fx-track)" />
        </radialGradient>
      </defs>
      <path d={arc} fill="none" stroke="url(#fx-gauge-shade)" strokeWidth="46" />
      <path className="fx-gauge-arc" d={arc} fill="none" stroke="url(#fx-gauge-g)" strokeWidth="46" pathLength="100" style={{ strokeDasharray: `${(theta / 180) * 100} 100` }} />
      <g className="fx-gauge-cap" style={{ transform: `rotate(${theta}deg)` }}>
        <rect x="17" y="146" width="46" height="18" rx="9" fill="var(--brand)" />
      </g>
      <g className="fx-needle" style={{ transform: `translate(150px, 140px) rotate(${theta - 180}deg)` }}>
        <path d="M -12 -13 L 22 0 L -12 13 L -4 0 Z" fill="var(--ink)" stroke="var(--ink)" strokeWidth="3" strokeLinejoin="round" />
      </g>
    </svg>
  )
}

/* ---------------- Hatched deal bars ---------------- */
export function DealsChart({ data, months }) {
  const rows = data.months.slice(-months)
  const peak = rows.reduce((b, r, i) => (r.v > rows[b].v ? i : b), 0)
  const [active, setActive] = useState(null)
  const on = active ?? peak
  const ticks = [250, 200, 150, 100, 50, 0]
  return (
    <div className="fx-deals" key={`${data.label}-${months}`}>
      <div className="fx-deals-axis">
        {ticks.map((t, i) => (
          <span key={t} className="rv" style={{ bottom: `${(t / data.max) * 100}%`, '--i': 3 + i * 0.3 }}>
            {t}
          </span>
        ))}
      </div>
      <div className="fx-deals-cols" onMouseLeave={() => setActive(null)}>
        {rows.map((r, i) => (
          <button
            key={r.m}
            type="button"
            className={`fx-deal ${i === on ? 'on' : ''}`}
            style={{ '--i': i }}
            onMouseEnter={() => setActive(i)}
            onFocus={() => setActive(i)}
            aria-label={`${r.m}: ${r.v}${data.unit}`}
          >
            <span className="fx-deal-track">
              <span className="fx-deal-bar" style={{ height: `${(r.v / data.max) * 100}%` }}>
                <i className="fx-deal-dot" />
                <b className="fx-deal-tip">
                  {r.v}
                  {data.unit}
                </b>
              </span>
            </span>
            <em>{r.m}</em>
          </button>
        ))}
      </div>
    </div>
  )
}

/* ---------------- Meeting grid ----------------
   Eight days × three slots of circles. Booked slots are peach; the
   selected one turns orange and opens the dark meeting card. */
const dayLabel = (d) => `${DAYS[d.getDay()]}, ${d.getDate()}`

export function MeetingGrid({ shift, setShift }) {
  const { toast } = useApp()
  const { meetings, openFx } = useCrm()
  const [sel, setSel] = useState('m5')
  const offsets = Array.from({ length: 8 }, (_, i) => i - 2 + shift)
  const today = new Date()
  const dates = offsets.map((o) => {
    const d = new Date(today)
    d.setDate(today.getDate() + o)
    return d
  })
  const find = (o, slot) => meetings.find((m) => m.day === o && m.slot === slot)
  const selected = meetings.find((m) => m.id === sel)
  const col = selected ? offsets.indexOf(selected.day) : -1
  const slot = selected ? SLOTS.find((s) => s.id === selected.slot) : null
  const start = col + 3 + 4 <= 11 ? col + 3 : Math.max(2, col - 2)

  return (
    <div className="fx-week" key={shift}>
      <button type="button" className="fx-arrow" onClick={() => setShift((s) => s - 7)} aria-label="Previous week">
        <Icon name="chevLeft" size={15} stroke={2} />
      </button>
      {dates.map((d, i) => (
        <span key={i} className={`fx-day ${offsets[i] === 0 ? 'today' : ''}`} style={{ '--i': i }}>
          {dayLabel(d)}
        </span>
      ))}
      <button type="button" className="fx-arrow" onClick={() => setShift((s) => s + 7)} aria-label="Next week">
        <Icon name="chevRight" size={15} stroke={2} />
      </button>

      {SLOTS.map((s, r) => (
        <div key={s.id} className="fx-slot-row">
          <span className="fx-time" style={{ gridRow: r + 2 }}>
            {s.label}
          </span>
          {offsets.map((o, i) => {
            const m = find(o, s.id)
            return (
              <button
                key={o}
                type="button"
                className={`fx-cell ${m ? 'booked' : ''} ${m && m.id === sel ? 'on' : ''}`}
                style={{ gridColumn: i + 2, gridRow: r + 2, '--k': r * 8 + i }}
                onClick={() => (m ? setSel((x) => (x === m.id ? null : m.id)) : openFx('meeting', { day: o, slot: s.id }))}
                aria-label={m ? `${m.title}, ${dayLabel(dates[i])} ${s.label}` : `Book ${dayLabel(dates[i])} ${s.label}`}
              >
                {m ? null : <Icon name="plus" size={16} className="fx-cell-plus" />}
              </button>
            )
          })}
        </div>
      ))}

      {selected && col >= 0 ? (
        <div className="fx-meet" key={selected.id} style={{ gridColumn: `${start} / span 4`, gridRow: `2 / span ${SLOTS.length}` }}>
          <button type="button" className="fx-meet-x" onClick={() => setSel(null)} aria-label="Close">
            <Icon name="close" size={17} stroke={2} />
          </button>
          <strong>{selected.title}</strong>
          <div className="fx-meet-tags">
            <span className="fx-tag orange">{selected.project}</span>
            <span className="fx-tag">
              <Icon name="clock" size={13} />
              {selected.time ?? `${slot.from} - ${slot.to}`}
            </span>
          </div>
          <div className="fx-meet-foot">
            <span className="fx-faces">
              {selected.people.map((p) => (
                <Face key={p} id={p} size={36} />
              ))}
              {selected.extra ? <b>+{selected.extra}</b> : null}
            </span>
            <small>Join meeting on google meet</small>
            <button type="button" className="fx-meet-join" onClick={() => toast('Joining Google Meet', `${selected.title} · ${selected.project}`, { icon: 'video' })} aria-label="Join meeting">
              <Icon name="plus" size={20} stroke={2} />
            </button>
          </div>
        </div>
      ) : null}
    </div>
  )
}
