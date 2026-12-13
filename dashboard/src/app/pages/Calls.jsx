import { useEffect, useMemo, useRef, useState } from 'react'
import Icon from '../../components/Icon'
import { CountUp, Empty, PageHead, Segmented } from '../../components/ui'
import { useApp } from '../../lib/store'
import { clock, initials, mmss, uid } from '../../lib/format'
import { money } from '../../lib/numbers'
import { prefersReduced, useFlip } from '../../lib/motion'
import { isOpen } from '../crm'
import { useCrm } from '../store'
import { Face } from '../Marks'
import { CONTACTS } from './messagesData'
import { FAVOURITES, KEYS, PREVIOUS_WEEK_MINS, RECENT, UPCOMING, lastSevenDays } from './callsData'

/* ------------------------------------------------------------------
   Calls — ported from v22: the call stage (start / join, live timer,
   mute, camera, end), minutes this week, upcoming calls and recent
   calls. Jet adds the sales side: a dialer, ringing → connected,
   hold, call-log filters, deal context and a post-call wrap-up that
   books the follow-up.
   ------------------------------------------------------------------ */

const DIR = {
  in: { icon: 'arrowDownLeft', label: 'Incoming' },
  out: { icon: 'arrowUpRight', label: 'Outgoing' },
  missed: { icon: 'arrowDownLeft', label: 'Missed' },
}
const digits = (s) => s.replace(/\D/g, '')
const timeLabel = (d) => clock(d).replace(/^0/, '')
const length = (s) => (s ? mmss(s) : '—')

/** Upcoming calls with absolute start times, counted from `now`. */
function plan(now) {
  return UPCOMING.map((u) => {
    if (u.in != null) {
      const ms = now + u.in * 60000
      return { ...u, at: u.in > 30 ? Math.ceil(ms / 900000) * 900000 : ms }
    }
    const d = new Date(now)
    d.setDate(d.getDate() + u.day)
    d.setHours(u.at[0], u.at[1], 0, 0)
    while (d.getDay() === 0 || d.getDay() === 6) d.setDate(d.getDate() + 1) // business days only
    return { ...u, at: d.getTime() }
  })
}
const whenLabel = (at, now) => {
  const d = new Date(at)
  const days = Math.round((new Date(at).setHours(0, 0, 0, 0) - new Date(now).setHours(0, 0, 0, 0)) / 864e5)
  const day = days <= 0 ? 'Today' : days === 1 ? 'Tomorrow' : d.toLocaleDateString('en-US', { weekday: 'short' })
  return `${day} · ${timeLabel(d)}`
}
const untilLabel = (at, now) => {
  const m = Math.ceil((at - now) / 60000)
  if (m <= 0) return 'Starting now'
  if (m < 60) return `Starts in ${m} min`
  return `Starts in ${Math.floor(m / 60)}h${m % 60 ? ` ${m % 60}m` : ''}`
}

/** Client photo with an initials fallback, teammates via Face, a keypad glyph for raw numbers. */
function Avatar({ who, size = 44 }) {
  const [broken, setBroken] = useState(false)
  if (who.face) return <Face id={who.face} size={size} />
  if (who.kind === 'number') {
    return (
      <span className="photo call-num-face" style={{ width: size, height: size, '--hue': 24 }} title={who.name}>
        <Icon name="phone" size={size * 0.42} />
      </span>
    )
  }
  return (
    <span className="photo" style={{ width: size, height: size, '--hue': who.hue, fontSize: size * 0.36 }} title={who.name}>
      {who.photo && !broken ? <img src={who.photo} alt="" loading="lazy" draggable="false" onError={() => setBroken(true)} /> : initials(who.name)}
    </span>
  )
}

const fromUpcoming = (u) => ({ key: u.id, who: CONTACTS[u.contact], title: u.title, type: u.type, team: u.team, video: u.video, dir: 'out', upcomingId: u.id, points: u.points ?? [] })

export default function Calls() {
  const { toast, booting } = useApp()
  const { params, deals, log, openFx, addTask } = useCrm()

  /* the deal each client is on, read live from the pipeline */
  const dealOf = useMemo(() => {
    const map = {}
    Object.values(CONTACTS).forEach((p) => {
      if (p.kind !== 'client') return
      const open = deals.filter((d) => d.company === p.company && isOpen(d)).sort((a, b) => b.value - a.value)
      map[p.id] = open.find((d) => d.title === p.deal) ?? open[0] ?? null
    })
    return map
  }, [deals])

  const fromContact = (who, video = false) => ({
    key: uid(),
    who,
    title: who.kind === 'client' ? `${dealOf[who.id]?.title ?? 'Account'} call` : who.kind === 'team' ? `Sync with ${who.name.split(' ')[0]}` : 'Outbound call',
    type: who.kind === 'team' ? 'Internal' : 'Call',
    team: [],
    video,
    dir: 'out',
  })

  // arriving from Messages (“Call Marcus”) starts ringing straight away
  const incoming = params?.call && CONTACTS[params.call] ? CONTACTS[params.call] : null
  const [call, setCall] = useState(() => (incoming ? fromContact(incoming, Boolean(params.video)) : null))
  const [phase, setPhase] = useState(incoming ? 'ringing' : 'idle')
  const [secs, setSecs] = useState(0)
  const [muted, setMuted] = useState(false)
  const [cam, setCam] = useState(Boolean(params?.video))
  const [held, setHeld] = useState(false)
  const [ticked, setTicked] = useState([])
  const [wrap, setWrap] = useState(null)
  const [now, setNow] = useState(() => Date.now())
  const [upcoming, setUpcoming] = useState(() => plan(Date.now()))
  const [recent, setRecent] = useState(RECENT)
  const [week, setWeek] = useState(lastSevenDays)
  const [filter, setFilter] = useState('all')
  const [num, setNum] = useState('')
  const listRef = useRef(null)
  const recentCard = useRef(null)
  const greeted = useRef(false)

  const onCall = phase === 'ringing' || phase === 'live'
  const next = upcoming[0] ? fromUpcoming(upcoming[0]) : null
  const subject = phase === 'idle' ? next : phase === 'wrap' ? null : call
  const who = phase === 'wrap' ? wrap.who : subject?.who
  const deal = who ? dealOf[who.id] : null
  const lead = booting ? 900 : 250

  /* ---------- clocks ---------- */
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 15000)
    return () => window.clearInterval(t)
  }, [])
  useEffect(() => {
    if (phase !== 'ringing') return undefined
    const t = window.setTimeout(() => setPhase('live'), 1900)
    return () => window.clearTimeout(t)
  }, [phase])
  useEffect(() => {
    if (phase !== 'live' || held) return undefined
    const t = window.setInterval(() => setSecs((s) => s + 1), 1000)
    return () => window.clearInterval(t)
  }, [phase, held])
  useEffect(() => {
    if (greeted.current || !incoming) return
    greeted.current = true
    toast(`Calling ${incoming.name}…`, incoming.kind === 'client' ? incoming.company : incoming.role, { icon: params?.video ? 'video' : 'phone' })
  }, [incoming, params, toast])

  /* ---------- call control ---------- */
  const start = (s, ring) => {
    if (onCall) {
      toast('You’re already on a call', `Finish with ${call.who.name} first.`, { icon: 'phone' })
      return false
    }
    setCall(s)
    setSecs(0)
    setMuted(false)
    setHeld(false)
    setTicked([])
    setCam(s.video)
    setWrap(null)
    setPhase(ring ? 'ringing' : 'live')
    return true
  }
  const toTop = () => window.scrollTo({ top: 0, behavior: prefersReduced() ? 'auto' : 'smooth' })

  const join = (u) => {
    if (start(fromUpcoming(u), false)) {
      toast('Joined the call', `${u.title} · ${CONTACTS[u.contact].company}`, { icon: u.video ? 'video' : 'phone' })
      toTop()
    }
  }
  const callBack = (p) => {
    if (start(fromContact(p), true)) {
      toast('Calling back', p.kind === 'number' ? p.name : `${p.name} · ${p.kind === 'client' ? p.company : p.role}`, { icon: 'phone' })
      toTop()
    }
  }

  const end = () => {
    if (phase === 'ringing') {
      setPhase('idle')
      setCall(null)
      toast('Call cancelled', call.who.name, { icon: 'phoneOff' })
      return
    }
    const p = call.who
    setRecent((r) => [{ id: uid(), who: p, contact: p.id, dir: call.dir, when: `Today, ${timeLabel(new Date())}`, dur: secs, note: call.title, fresh: true }, ...r])
    setWeek((w) => w.map((d) => (d.today ? { ...d, mins: d.mins + Math.max(1, Math.round(secs / 60)), calls: d.calls + 1 } : d)))
    if (call.upcomingId) setUpcoming((list) => list.filter((u) => u.id !== call.upcomingId))
    setWrap({ who: p, dur: secs, task: false, meeting: false, covered: ticked.length, of: call.points?.length ?? 0 })
    setPhase('wrap')
    setCall(null)
    toast('Call ended', `Lasted ${mmss(secs)} — added to the call log.`, { icon: 'phoneOff' })
    log({ icon: 'phone', tone: 'green', text: p.kind === 'client' ? `called ${p.name} at ${p.company} · ${mmss(secs)}` : `called ${p.name} · ${mmss(secs)}` })
  }

  const followTask = () => {
    const p = wrap.who
    addTask({ type: 'call', title: `Follow up with ${p.kind === 'number' ? p.name : p.name.split(' ')[0]}`, company: p.kind === 'client' ? p.company : 'Internal', due: 1, priority: 'medium', owner: 'me' })
    setWrap((w) => ({ ...w, task: true }))
  }
  const followMeeting = () => {
    openFx('meeting', { day: 1, slot: 's12' })
    setWrap((w) => ({ ...w, meeting: true }))
  }

  /* ---------- dialer ---------- */
  const typed = digits(num)
  const people = Object.values(CONTACTS)
  const exact = typed.length >= 6 ? people.find((p) => digits(p.phone) === typed || digits(p.phone).endsWith(typed)) : null
  const matches = typed.length >= 3 && !exact ? people.filter((p) => digits(p.phone).includes(typed)).slice(0, 2) : []
  const canDial = typed.length >= 3 && !onCall
  const press = (k) => setNum((n) => (n + k).slice(0, 20))
  const dial = () => {
    if (!canDial) return
    const p = exact ?? { id: `n${typed}`, kind: 'number', name: num.trim(), company: 'Unknown number', phone: num.trim() }
    if (start(fromContact(p), true)) {
      toast(`Calling ${p.kind === 'number' ? p.name : p.name}…`, p.kind === 'number' ? 'Outbound call' : p.phone, { icon: 'phone' })
      setNum('')
    }
  }

  /* ---------- week ---------- */
  const total = week.reduce((s, d) => s + d.mins, 0)
  const callsTotal = week.reduce((s, d) => s + d.calls, 0)
  const peak = Math.max(...week.map((d) => d.mins))
  const trend = Math.round(((total - PREVIOUS_WEEK_MINS) / PREVIOUS_WEEK_MINS) * 100)
  const missed = recent.filter((r) => r.dir === 'missed').length

  /* ---------- call log ---------- */
  const shown = recent.filter((r) => filter === 'all' || r.dir === filter)
  useFlip(listRef, shown.length)
  const countOf = (dir) => recent.filter((r) => r.dir === dir).length

  /* ---------- stage copy ---------- */
  const chip =
    phase === 'idle' ? (next ? untilLabel(upcoming[0].at, now) : 'Nothing scheduled') : phase === 'ringing' ? 'Calling…' : phase === 'live' ? (held ? 'On hold' : 'Live') : 'Call ended'
  const title = phase === 'wrap' ? `Call with ${wrap.who.name}` : (subject?.title ?? 'You’re all caught up')
  const team = subject?.team ?? []
  const sub =
    phase === 'idle'
      ? next
        ? `${who.name}, ${who.company}${team.length ? ` · with ${team.map((t) => CONTACTS[t]?.name.split(' ')[0]).join(' & ')}` : ''}`
        : 'Dial a number or call back a client from the log.'
      : phase === 'ringing'
        ? `${who.name} · ${who.phone}`
        : phase === 'live'
          ? mmss(secs)
          : `${mmss(wrap.dur)} · logged${wrap.who.kind === 'client' ? ` to ${wrap.who.company}` : ''}${wrap.of ? ` · ${wrap.covered}/${wrap.of} points covered` : ''}`

  return (
    <div className="call-page">
      <PageHead title="Calls" sub="Your sales line: dial out, join what’s next and keep the call log tidy.">
        {missed ? (
          <button
            type="button"
            className="btn lg call-missed-btn"
            onClick={() => {
              setFilter('missed')
              recentCard.current?.scrollIntoView({ behavior: prefersReduced() ? 'auto' : 'smooth', block: 'start' })
            }}
          >
            <i />
            {missed} missed
          </button>
        ) : null}
        <button type="button" className="btn solid lg" onClick={() => openFx('meeting', { day: 1, slot: 's12' })}>
          <Icon name="calendar" size={18} />
          Schedule call
        </button>
      </PageHead>

      <div className="call-top">
        {/* ---------------- stage ---------------- */}
        <section className={`card fx-card call-stage ${phase} ${held ? 'held' : ''}`} style={{ '--d': '60ms' }} aria-live="polite">
          <div className="call-people rv" style={{ '--i': 0 }} key={phase === 'wrap' ? 'wrap' : (subject?.key ?? 'none')}>
            <div className="call-rings" aria-hidden="true">
              <i />
              <i />
              <i />
            </div>
            {who ? (
              <span className="call-face s0">
                <Avatar who={who} size={96} />
              </span>
            ) : (
              <span className="call-face s0 call-face-empty">
                <Icon name="check" size={34} stroke={2} />
              </span>
            )}
            {phase !== 'wrap'
              ? team.slice(0, 3).map((id, i) => (
                  <span key={id} className={`call-face s${i + 1}`}>
                    <Face id={id} size={56} />
                  </span>
                ))
              : null}
          </div>

          <div className="call-copy rv" style={{ '--i': 1 }}>
            <span className={`call-chip ${phase}`}>
              {phase === 'live' || phase === 'ringing' ? <i /> : null}
              {phase === 'wrap' ? <Icon name="check" size={15} stroke={2.2} /> : null}
              {chip}
            </span>
            <h2>{title}</h2>
            <p className="call-sub">{sub}</p>
            {phase !== 'wrap' && who ? (
              <div className="call-tags">
                {deal ? (
                  <span className="call-tag orange">
                    {deal.title} · {money(deal.value)}
                  </span>
                ) : null}
                {subject?.type ? <span className="call-tag">{subject.type}</span> : null}
                <span className="call-tag">
                  <Icon name={subject?.video ? 'video' : 'phone'} size={15} />
                  {subject?.video ? 'Video' : 'Phone'}
                </span>
              </div>
            ) : null}
            {phase !== 'wrap' && subject?.points?.length ? (
              <ul className="call-points" aria-label="Talking points">
                {subject.points.map((pt, i) => {
                  const done = ticked.includes(i)
                  return (
                    <li key={pt} style={{ '--k': i }}>
                      <button
                        type="button"
                        className={done ? 'done' : ''}
                        disabled={phase !== 'live'}
                        aria-pressed={done}
                        onClick={() => setTicked((t) => (t.includes(i) ? t.filter((x) => x !== i) : [...t, i]))}
                      >
                        <i>{done ? <Icon name="check" size={13} stroke={2.6} /> : null}</i>
                        {pt}
                      </button>
                    </li>
                  )
                })}
              </ul>
            ) : null}
          </div>

          {phase === 'live' ? (
            <div className="call-wave" aria-hidden="true">
              {Array.from({ length: 22 }, (_, i) => (
                <i key={i} style={{ '--i': i }} className={muted || held ? 'quiet' : ''} />
              ))}
            </div>
          ) : null}

          <div className="call-controls rv" style={{ '--i': 2 }}>
            {phase === 'idle' ? (
              <>
                <button type="button" className="call-start" onClick={() => next && join(upcoming[0])} disabled={!next}>
                  <Icon name={next?.video ? 'video' : 'phone'} size={20} />
                  {next ? 'Start call' : 'No calls queued'}
                </button>
                {next ? (
                  <button type="button" className="call-ghost" onClick={() => openFx('meeting', { day: 1, slot: 's12' })}>
                    <Icon name="calendar" size={18} />
                    Reschedule
                  </button>
                ) : null}
              </>
            ) : phase === 'ringing' ? (
              <>
                <button type="button" className="call-ctrl end" onClick={end} aria-label="Cancel call">
                  <Icon name="phoneOff" size={22} />
                </button>
                <span className="call-hint">Ringing {who.name.split(' ')[0]}…</span>
              </>
            ) : phase === 'live' ? (
              <>
                <button type="button" className={`call-ctrl ${muted ? 'off' : ''}`} onClick={() => setMuted((m) => !m)} aria-label={muted ? 'Unmute' : 'Mute'} aria-pressed={muted} title={muted ? 'Unmute' : 'Mute'}>
                  <Icon name={muted ? 'micOff' : 'mic'} size={22} />
                </button>
                <button type="button" className={`call-ctrl ${cam ? '' : 'off'}`} onClick={() => setCam((c) => !c)} aria-label={cam ? 'Turn camera off' : 'Turn camera on'} aria-pressed={!cam} title="Camera">
                  <Icon name="video" size={22} />
                </button>
                <button type="button" className={`call-ctrl ${held ? 'off' : ''}`} onClick={() => setHeld((h) => !h)} aria-label={held ? 'Resume call' : 'Hold call'} aria-pressed={held} title={held ? 'Resume' : 'Hold'}>
                  <Icon name={held ? 'play' : 'pause'} size={22} />
                </button>
                <button type="button" className="call-ctrl end" onClick={end} aria-label="End call" title="End call">
                  <Icon name="phoneOff" size={22} />
                </button>
              </>
            ) : (
              <>
                <button type="button" className="call-start" onClick={followMeeting} disabled={wrap.meeting}>
                  <Icon name={wrap.meeting ? 'check' : 'calendar'} size={19} />
                  {wrap.meeting ? 'Follow-up booked' : 'Book follow-up'}
                </button>
                <button type="button" className="call-ghost" onClick={followTask} disabled={wrap.task}>
                  <Icon name={wrap.task ? 'check' : 'checkSquare'} size={18} />
                  {wrap.task ? 'Task added' : 'Add task'}
                </button>
                <button type="button" className="call-ghost" onClick={() => setPhase('idle')}>
                  Done
                </button>
              </>
            )}
          </div>
        </section>

        {/* ---------------- dialer ---------------- */}
        <section className="card fx-card call-dialer" style={{ '--d': '140ms' }}>
          <header className="fx-card-head rv" style={{ '--i': 0 }}>
            <h2 className="fx-title">Dialer</h2>
            <span className={`fx-pill ${onCall ? 'orange' : 'green'}`}>{onCall ? 'On a call' : 'Line free'}</span>
          </header>
          <div className="call-display rv" style={{ '--i': 1 }}>
            <input
              type="tel"
              inputMode="tel"
              value={num}
              onChange={(e) => setNum(e.target.value.replace(/[^\d+*#() -]/g, '').slice(0, 20))}
              onKeyDown={(e) => e.key === 'Enter' && dial()}
              placeholder="Enter a number"
              aria-label="Phone number"
            />
            {num ? (
              <button type="button" className="call-backspace" onClick={() => setNum((n) => n.slice(0, -1))} aria-label="Delete last digit">
                <Icon name="chevLeft" size={20} stroke={2} />
              </button>
            ) : null}
          </div>
          <div className="call-match rv" style={{ '--i': 2 }}>
            {exact ? (
              <span className="call-match-one">
                <Avatar who={exact} size={30} />
                <span>
                  <b>{exact.name}</b> · {exact.kind === 'client' ? exact.company : exact.role}
                </span>
              </span>
            ) : matches.length ? (
              matches.map((p) => (
                <button key={p.id} type="button" className="call-chip-btn" onClick={() => setNum(p.phone)}>
                  <Avatar who={p} size={26} />
                  {p.name.split(' ')[0]}
                </button>
              ))
            ) : typed.length >= 3 ? (
              <span className="call-match-none">Unknown number</span>
            ) : (
              FAVOURITES.map((id) => (
                <button key={id} type="button" className="call-chip-btn" onClick={() => setNum(CONTACTS[id].phone)} title={`${CONTACTS[id].name} · ${CONTACTS[id].phone}`}>
                  <Avatar who={CONTACTS[id]} size={26} />
                  {CONTACTS[id].name.split(' ')[0]}
                </button>
              ))
            )}
          </div>
          <div className="call-keys rv" style={{ '--i': 3 }}>
            {KEYS.map(([k, letters]) => (
              <button key={k} type="button" className="call-key" onClick={() => press(k)} aria-label={`Dial ${k}`}>
                <b>{k}</b>
                <small>{letters || ' '}</small>
              </button>
            ))}
          </div>
          <button type="button" className="call-dial rv" style={{ '--i': 4 }} onClick={dial} disabled={!canDial}>
            <Icon name="phone" size={20} />
            {onCall ? 'On a call' : exact ? `Call ${exact.name.split(' ')[0]}` : 'Call'}
          </button>
        </section>

        {/* ---------------- minutes this week ---------------- */}
        <section className="card fx-card call-week" style={{ '--d': '220ms' }}>
          <header className="fx-card-head rv" style={{ '--i': 0 }}>
            <div>
              <h2 className="fx-title">Call minutes</h2>
              <small className="fx-muted">Last 7 days</small>
            </div>
            <span className={`fx-badge ${trend < 0 ? 'down' : ''}`}>
              {trend >= 0 ? '+' : ''}
              {trend}%
            </span>
          </header>
          <div className="call-week-total rv" style={{ '--i': 1 }}>
            <strong>
              <CountUp value={total} delay={lead + 500} />
            </strong>
            <small>min</small>
          </div>
          <p className="call-week-meta rv" style={{ '--i': 2 }}>
            {callsTotal} calls · avg {mmss((total * 60) / callsTotal)} · {missed} missed
          </p>
          <div className="call-bars">
            {week.map((d, i) => (
              <div key={d.key} className={`call-bar ${d.mins === peak ? 'peak' : ''} ${d.today ? 'today' : ''}`} style={{ '--i': i }}>
                <span className="call-bar-track">
                  <i style={{ height: `${Math.max(4, (d.mins / peak) * 100)}%` }}>
                    <em>
                      {d.mins} min · {d.calls} calls
                    </em>
                  </i>
                </span>
                <small>{d.label}</small>
              </div>
            ))}
          </div>
        </section>
      </div>

      <div className="call-lists">
        {/* ---------------- upcoming ---------------- */}
        <section className="card fx-card call-upcoming" style={{ '--d': '280ms' }}>
          <header className="fx-card-head rv" style={{ '--i': 0 }}>
            <div>
              <h2 className="fx-title">Upcoming</h2>
              <small className="fx-muted">{upcoming.length} scheduled · demos, negotiations and check-ins</small>
            </div>
          </header>
          <ul className="call-list">
            {upcoming.map((u, i) => {
              const p = CONTACTS[u.contact]
              const isThis = onCall && call?.upcomingId === u.id
              return (
                <li key={u.id} data-flip={u.id} className={`call-row ${isThis ? 'live' : ''}`} style={{ '--r': i }}>
                  <span className={`call-ic ${u.video ? '' : 'phone'}`}>
                    <Icon name={u.video ? 'video' : 'phone'} size={19} />
                  </span>
                  <div className="call-text">
                    <b>{u.title}</b>
                    <small>
                      {p.company} · {whenLabel(u.at, now)}
                    </small>
                  </div>
                  <span className="fx-pill call-type">{u.type}</span>
                  <span className="fx-faces call-faces">
                    <Avatar who={p} size={36} />
                    {u.team.map((t) => (
                      <Face key={t} id={t} size={36} />
                    ))}
                  </span>
                  <button type="button" className="btn tiny solid call-join" onClick={() => join(u)} disabled={isThis}>
                    {isThis ? 'Live' : 'Join'}
                  </button>
                </li>
              )
            })}
          </ul>
          {upcoming.length === 0 ? <Empty icon="calendar" title="Nothing scheduled" body="Book your next demo or follow-up call." /> : null}
        </section>

        {/* ---------------- call log ---------------- */}
        <section className="card fx-card call-recent" ref={recentCard} style={{ '--d': '340ms' }}>
          <header className="fx-card-head rv" style={{ '--i': 0 }}>
            <div>
              <h2 className="fx-title">Call log</h2>
              <small className="fx-muted">
                {recent.length} calls · {missed} missed
              </small>
            </div>
            <Segmented
              label="Filter calls"
              value={filter}
              onChange={setFilter}
              items={[
                { key: 'all', label: 'All', count: recent.length },
                { key: 'in', label: 'Incoming', count: countOf('in') },
                { key: 'out', label: 'Outgoing', count: countOf('out') },
                { key: 'missed', label: 'Missed', count: missed },
              ]}
            />
          </header>
          <ul className="call-list" ref={listRef} key={filter}>
            {shown.map((r, i) => {
              const p = r.who ?? CONTACTS[r.contact]
              return (
                <li key={r.id} data-flip={r.id} className={`call-row ${r.dir} ${r.fresh ? 'fresh' : ''}`} style={{ '--r': i }}>
                  <Avatar who={p} size={46} />
                  <div className="call-text">
                    <b>
                      {p.name}
                      <span>{p.kind === 'team' ? 'Team' : p.company}</span>
                    </b>
                    <small className={`call-dir ${r.dir}`}>
                      <Icon name={DIR[r.dir].icon} size={14} stroke={2} />
                      {DIR[r.dir].label} · {r.when}
                    </small>
                  </div>
                  <span className="call-note">{r.note}</span>
                  <span className="call-dur">{length(r.dur)}</span>
                  <button type="button" className="fx-round soft sm" onClick={() => callBack(p)} aria-label={`Call ${p.name} back`} title="Call back">
                    <Icon name="phone" size={16} />
                  </button>
                </li>
              )
            })}
          </ul>
          {shown.length === 0 ? <Empty icon="phone" title="No calls here" body="Nothing in this filter yet." /> : null}
        </section>
      </div>
    </div>
  )
}
