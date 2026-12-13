import { useMemo, useState } from 'react'
import Icon from '../../components/Icon'
import { CountUp, PageHead, Ring, Segmented } from '../../components/ui'
import { useApp } from '../../lib/store'
import { useNow } from '../../lib/clock'
import { initials } from '../../lib/format'
import { burstFrom } from '../../lib/burst'
import { useCrm } from '../store'
import { Face } from '../Marks'
import { TEAM } from '../data'
import { OWNERS, REGIONS, computeMetrics, dayLabel, firstName, stageOf } from '../crm'
import { ACTIVITY_METRICS, COVERS, PERIODS, ROLES, SPECIALTIES, STATUSES, profileStore, useStore } from './profileData'
import { formatMoney, workspaceStore } from './settingsData'

/* ------------------------------------------------------------------
   Profile — v22's profile page as a sales rep profile: hero with
   status and quota, KPIs computed from Daniel's own deals, the week's
   calls / emails / meetings, specialties, recent activity and the team.
   ------------------------------------------------------------------ */

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const TODAY = (new Date().getDay() + 6) % 7 // 0 = Monday, like the activity arrays
const LAST_7 = Array.from({ length: 7 }, (_, k) => (TODAY + 1 + k) % 7) // oldest → today

const sum = (xs) => xs.reduce((a, v) => a + v, 0)
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1)
const ago = (ms) => {
  const m = Math.floor(ms / 60000)
  if (m < 1) return 'Just now'
  if (m < 60) return `${m}m ago`
  return `${Math.floor(m / 60)}h ago`
}
const attTone = (a) => (a >= 100 ? 'green' : a >= 75 ? 'amber' : 'red')

/** Daniel's own photo, or his initials on the chosen tint. */
function Me({ p, size }) {
  const [broken, setBroken] = useState('')
  const showPhoto = p.photo && broken !== p.photo
  return (
    <span className="photo prof-photo" style={{ width: size, height: size, '--hue': p.hue, fontSize: size * 0.34 }}>
      {showPhoto ? <img src={p.photo} alt="" draggable="false" onError={() => setBroken(p.photo)} /> : initials(`${p.first} ${p.last}`)}
    </span>
  )
}

export default function Profile() {
  const { booting } = useApp()
  const { deals, activity, members, addMember, go } = useCrm()
  const p = useStore(profileStore)
  const { currency } = useStore(workspaceStore)
  const [period, setPeriod] = useState(12)
  const [metric, setMetric] = useState('calls')
  const [feed, setFeed] = useState('me')
  const now = useNow(true, 30000)
  const lead = booting ? 900 : 250

  const m = useMemo(() => computeMetrics(deals, period, 'me'), [deals, period])
  // the week chart is a weekly rhythm, so it doesn't follow the period switch
  const week = useMemo(() => computeMetrics(deals, 12, 'me').activity, [deals])

  const money = (n) => formatMoney(n, currency, true)
  const status = STATUSES.find((s) => s.key === p.status) ?? STATUSES[0]
  const region = REGIONS.find((r) => r.key === p.territory) ?? REGIONS[0]

  /* ---------- quota ---------- */
  const rank = m.reps.findIndex((r) => r.key === 'me') + 1
  const mine = m.reps[rank - 1] ?? { value: 0, attainment: 0, deals: 0 }
  const teamAtt = Math.round((sum(m.reps.filter((r) => r.key !== 'me').map((r) => r.value)) / (m.quota * (OWNERS.length - 1))) * 100)

  /* ---------- KPI tiles ---------- */
  const k = Object.fromEntries(m.kpis.map((x) => [x.key, x]))
  const wonCount = sum(m.won)
  const lostCount = sum(m.lost)
  const tiles = [
    { key: 'revenue', label: 'Won revenue', icon: 'dollar', value: m.totalRevenue, fmt: money, delta: k.revenue.delta, unit: '%', accent: true },
    { key: 'won', label: 'Deals won', icon: 'trophy', value: wonCount, fmt: (n) => Math.round(n).toLocaleString('en-US'), note: `${lostCount} lost · ${mine.deals} on the board` },
    { key: 'winrate', label: 'Win rate', icon: 'target', value: k.winrate.value, fmt: (n) => `${Math.round(n)}%`, delta: k.winrate.delta, unit: ' pts' },
    { key: 'pipe', label: 'Open pipeline', icon: 'kanban', value: m.pipelineValue, fmt: money, note: `${m.openCount} open deals · ${money(m.weighted)} weighted` },
  ]

  /* ---------- activity chart ---------- */
  const series = week[metric]
  const peak = Math.max(1, ...series)
  const total = sum(series)
  const unit = ACTIVITY_METRICS.find((x) => x.key === metric).unit

  /* ---------- recent activity ---------- */
  const myEvents = useMemo(() => {
    const fromDeals = deals
      .filter((d) => d.owner === 'me')
      .map((d) => {
        if (d.stage === 'won') return { id: d.id, day: d.closed, icon: 'trophy', tone: 'green', text: `Won ${d.company} · ${d.title}`, sub: d.value }
        if (d.stage === 'lost') return { id: d.id, day: d.closed, icon: 'close', tone: 'red', text: `Lost ${d.company} · ${d.title}` }
        return { id: d.id, day: d.created, icon: 'kanban', tone: 'orange', text: `Opened ${d.title} with ${d.company}`, stage: d.stage, sub: d.value }
      })
      .sort((a, b) => b.day - a.day)
    return fromDeals.slice(0, 6)
  }, [deals])
  const live = activity.filter((a) => a.who === 'me' && a.at)
  const timeline =
    feed === 'me'
      ? [
          ...live.map((a) => ({ id: a.id, icon: a.icon, tone: a.tone, text: cap(a.text), when: ago(now - a.at) })),
          ...myEvents.map((e) => ({ ...e, when: dayLabel(e.day), sub: e.sub != null ? `${money(e.sub)}${e.stage ? ` · ${stageOf(e.stage).label}` : ''}` : null })),
        ].slice(0, 6)
      : activity.slice(0, 6).map((a) => ({ id: a.id, who: a.who, icon: a.icon, tone: a.tone, text: a.text, when: a.at ? ago(now - a.at) : a.ago }))

  const cycleStatus = () => {
    const i = STATUSES.findIndex((s) => s.key === p.status)
    profileStore.set({ status: STATUSES[(i + 1) % STATUSES.length].key })
  }
  const toggleSpecialty = (e, s) => {
    const on = p.specialties.includes(s)
    profileStore.set((st) => ({ specialties: on ? st.specialties.filter((x) => x !== s) : [...st.specialties, s] }))
    if (!on) burstFrom(e, { count: 12 })
  }

  return (
    <>
      <PageHead title="Profile" sub="Your numbers, your week and your team.">
        <Segmented label="Period" items={PERIODS} value={period} onChange={setPeriod} />
      </PageHead>

      {/* ---------------- hero ---------------- */}
      <section className="card fx-card prof-hero" style={{ '--d': '0ms' }}>
        <div className={`prof-cover ${p.cover}`}>
          <div className="prof-covers rv" style={{ '--i': 5 }} role="radiogroup" aria-label="Cover style">
            {COVERS.map((c) => (
              <button
                key={c.key}
                type="button"
                role="radio"
                aria-checked={p.cover === c.key}
                aria-label={`${c.label} cover`}
                title={`${c.label} cover`}
                className={`prof-swatch ${c.key} ${p.cover === c.key ? 'on' : ''}`}
                onClick={() => profileStore.set({ cover: c.key })}
              />
            ))}
          </div>
        </div>
        <div className="prof-hero-body">
          <span className="prof-avatar">
            <Me p={p} size={128} />
            <i className={`prof-dot ${status.key}`} />
          </span>
          <div className="prof-id">
            <h1 className="rv" style={{ '--i': 0 }}>
              {p.first} {p.last}
            </h1>
            <p className="rv" style={{ '--i': 1 }}>
              {p.title} · {p.team}
            </p>
            <span className="prof-meta rv" style={{ '--i': 2 }}>
              <span>
                <Icon name="mapPin" size={15} />
                {p.city} · {region.label}
              </span>
              <i />
              <span>
                <Icon name="mail" size={15} />
                {p.email}
              </span>
              <i />
              <span>
                <Icon name="phone" size={15} />
                {p.phone}
              </span>
            </span>
          </div>
          <div className="prof-quota rv" style={{ '--i': 3 }}>
            <Ring value={mine.attainment / 100} size={84} stroke={9} color="var(--brand)" track="var(--soft-3)">
              <b className="prof-ring-val">
                <CountUp value={mine.attainment} format={(n) => `${Math.round(n)}%`} delay={lead + 300} />
              </b>
            </Ring>
            <div>
              <small>Quota attainment</small>
              <strong>
                {money(mine.value)} <em>of {money(m.quota)}</em>
              </strong>
              <span className={`fx-pill ${rank <= 3 ? 'green' : 'orange'}`}>
                Rank #{rank} of {m.reps.length}
              </span>
            </div>
          </div>
          <div className="prof-actions rv" style={{ '--i': 4 }}>
            <button type="button" className={`prof-status ${status.key}`} onClick={cycleStatus} title="Change status">
              <i />
              <span key={status.key}>{status.label}</span>
            </button>
            <button type="button" className="btn solid lg" onClick={() => go('settings', { section: 'account' })}>
              <Icon name="edit" size={17} />
              Edit profile
            </button>
          </div>
        </div>
      </section>

      {/* ---------------- KPIs ---------------- */}
      <div className="prof-kpis">
        {tiles.map((t, i) => (
          <section key={t.key} className={`card fx-card prof-kpi ${t.accent ? 'accent' : ''}`} style={{ '--d': `${80 + i * 60}ms` }}>
            <span className="prof-kpi-head rv" style={{ '--i': 0 }}>
              <i>
                <Icon name={t.icon} size={17} />
              </i>
              {t.label}
            </span>
            <strong className="rv" style={{ '--i': 1 }}>
              <CountUp value={t.value} format={t.fmt} delay={lead + 200 + i * 80} duration={1200} />
            </strong>
            <span className="prof-kpi-foot rv" style={{ '--i': 2 }}>
              {t.delta != null ? (
                <>
                  <span className={`prof-delta ${t.delta >= 0 ? 'up' : 'down'}`}>
                    <Icon name={t.delta >= 0 ? 'arrowUp' : 'arrowDown'} size={12} stroke={2.4} />
                    {Math.abs(t.delta)}
                    {t.unit}
                  </span>
                  <small>vs previous {period} months</small>
                </>
              ) : (
                <small>{t.note}</small>
              )}
            </span>
          </section>
        ))}
      </div>

      <div className="prof-grid">
        {/* ---------------- about + specialties ---------------- */}
        <section className="card fx-card prof-about" style={{ '--d': '300ms' }}>
          <h2 className="fx-title rv" style={{ '--i': 0 }}>
            About
          </h2>
          <p className="rv" style={{ '--i': 1 }}>
            {p.bio}
          </p>
          <h3 className="rv" style={{ '--i': 2 }}>
            Specialties <small>tap to highlight</small>
          </h3>
          <div className="prof-chips">
            {SPECIALTIES.map((s, i) => {
              const on = p.specialties.includes(s)
              return (
                <button key={s} type="button" aria-pressed={on} className={`prof-chip rv ${on ? 'on' : ''}`} style={{ '--i': i + 3 }} onClick={(e) => toggleSpecialty(e, s)}>
                  {on ? <Icon name="check" size={14} stroke={2.2} /> : null}
                  {s}
                </button>
              )
            })}
          </div>
          <dl className="prof-facts rv" style={{ '--i': SPECIALTIES.length + 3 }}>
            <div>
              <dt>Territory</dt>
              <dd>{region.label}</dd>
            </div>
            <div>
              <dt>Quota · {period} months</dt>
              <dd>{money(m.quota)}</dd>
            </div>
            <div>
              <dt>Avg deal size</dt>
              <dd>{money(k.deal.value)}</dd>
            </div>
            <div>
              <dt>Sales cycle</dt>
              <dd>{k.cycle.value} days</dd>
            </div>
          </dl>
        </section>

        {/* ---------------- activity this week ---------------- */}
        <section className="card fx-card prof-week" style={{ '--d': '360ms' }}>
          <header className="fx-card-head rv" style={{ '--i': 0 }}>
            <div>
              <h2 className="fx-title">Activity this week</h2>
              <small className="fx-muted">
                Last 7 days · about {Math.round(total / 7)} {unit} a day
              </small>
            </div>
            <strong className="prof-week-total">
              <CountUp value={total} delay={lead + 500} />
              <small>{unit}</small>
            </strong>
          </header>
          <div className="prof-week-seg rv" style={{ '--i': 1 }}>
            <Segmented label="Activity type" size="sm" items={ACTIVITY_METRICS} value={metric} onChange={setMetric} />
          </div>
          <div className="prof-bars">
            {LAST_7.map((d, i) => {
              const v = series[d]
              return (
                <div key={d} className={`prof-col ${v === peak ? 'peak' : ''} ${i === 6 ? 'today' : ''}`} style={{ '--i': i }}>
                  <span className="prof-track">
                    <i style={{ height: `${Math.max(6, (v / peak) * 100)}%` }}>
                      <em>
                        {v} {unit}
                      </em>
                    </i>
                  </span>
                  <small>{i === 6 ? 'Today' : WEEKDAYS[d]}</small>
                </div>
              )
            })}
          </div>
        </section>

        {/* ---------------- recent activity ---------------- */}
        <section className="card fx-card prof-activity" style={{ '--d': '420ms' }}>
          <header className="fx-card-head rv" style={{ '--i': 0 }}>
            <h2 className="fx-title">Recent activity</h2>
            <Segmented
              label="Whose activity"
              size="sm"
              items={[
                { key: 'me', label: 'You' },
                { key: 'team', label: 'Team' },
              ]}
              value={feed}
              onChange={setFeed}
            />
          </header>
          <ol className="prof-timeline" key={feed}>
            {timeline.map((a, i) => (
              <li key={a.id} style={{ '--r': i }}>
                {a.who ? (
                  <span className="prof-tl-face">
                    <Face id={a.who} size={36} />
                    <i className={`prof-tl-badge ${a.tone ?? ''}`}>
                      <Icon name={a.icon} size={10} stroke={2.6} />
                    </i>
                  </span>
                ) : (
                  <span className={`prof-tl-ic ${a.tone ?? ''}`}>
                    <Icon name={a.icon} size={16} />
                  </span>
                )}
                <div>
                  <p>
                    {a.who ? <b>{firstName(a.who)} </b> : null}
                    {a.text}
                  </p>
                  <small>
                    {a.when}
                    {a.sub ? ` · ${a.sub}` : ''}
                  </small>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* ---------------- team ---------------- */}
        <section className="card fx-card prof-team" style={{ '--d': '480ms' }}>
          <header className="fx-card-head rv" style={{ '--i': 0 }}>
            <div>
              <h2 className="fx-title">Your team</h2>
              <small className="fx-muted">
                {members.length} people · {teamAtt}% of team quota
              </small>
            </div>
            <button type="button" className="fx-round soft prof-add" onClick={addMember} aria-label="Add teammate" title="Add teammate">
              <Icon name="plus" size={20} />
            </button>
          </header>
          <ul className="prof-team-list">
            {members.map((mem, i) => {
              const rep = m.reps.find((r) => r.key === mem.id)
              return (
                <li key={mem.id} className={mem.fresh ? 'fresh' : ''} style={{ '--r': i }}>
                  <span className="prof-team-face">
                    <Face id={mem.id} size={42} />
                    {mem.online ? <i /> : null}
                  </span>
                  <span className="prof-team-name">
                    <strong>{TEAM[mem.id]?.name}</strong>
                    <small>{ROLES[mem.id] ?? 'Teammate'}</small>
                  </span>
                  {rep ? (
                    <span className={`fx-pill ${attTone(rep.attainment)}`} title={`${money(rep.value)} won · ${rep.deals} deals`}>
                      {rep.attainment}%
                    </span>
                  ) : (
                    <span className="fx-pill blue">New</span>
                  )}
                  <button type="button" className="fx-round soft sm" onClick={() => go('messages')} aria-label={`Message ${TEAM[mem.id]?.name}`}>
                    <Icon name="chat" size={15} />
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      </div>
    </>
  )
}
