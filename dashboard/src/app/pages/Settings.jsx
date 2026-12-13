import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Icon from '../../components/Icon'
import { Dropdown, MenuItem, Modal, PageHead, Popover, Segmented, Toggle } from '../../components/ui'
import { useApp } from '../../lib/store'
import { useSlider } from '../../lib/slider'
import { burstFrom } from '../../lib/burst'
import { prefersReduced } from '../../lib/motion'
import { MONTHS, initials, isoDay } from '../../lib/format'
import { useCrm } from '../store'
import { AppMark } from '../Marks'
import { TEAM } from '../data'
import { REGIONS, dayToDate, isOpen } from '../crm'
import { PROFILE_DEFAULT, PROFILE_FIELDS, TINTS, profileStore, useStore } from './profileData'
import { BRAND } from '../../config'
import {
  CURRENCIES,
  DEFAULT_STAGES,
  FISCAL,
  INTEGRATIONS,
  INTEGRATIONS_DEFAULT,
  LANGUAGES,
  NOTIFY,
  SECTIONS,
  WEEK,
  WORKSPACE_DEFAULT,
  WORKSPACE_FIELDS,
  formatMoney,
  integrationStore,
  securityStore,
  workspaceStore,
} from './settingsData'

/* ------------------------------------------------------------------
   Settings — v22's settings page as CRM workspace settings. Edits go
   into a draft: a floating bar counts unsaved changes and offers
   Discard / Save (or ⌘S). Theme, motion, integrations and sessions
   apply straight away, like v22's appearance switch.
   ------------------------------------------------------------------ */

const pick = (o, keys) => Object.fromEntries(keys.map((k) => [k, o[k]]))
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`
const sectionLabel = (key) => SECTIONS.find((s) => s.key === key)?.label ?? key

/** Plain draft fields → the section they belong to. */
const FIELD_SECTION = {
  first: 'account',
  last: 'account',
  title: 'account',
  team: 'account',
  email: 'account',
  phone: 'account',
  city: 'account',
  territory: 'account',
  bio: 'account',
  photo: 'account',
  hue: 'account',
  currency: 'region',
  language: 'region',
  weekStart: 'region',
  fiscal: 'region',
  region: 'region',
}

function diff(draft, saved) {
  const out = []
  for (const [k, sec] of Object.entries(FIELD_SECTION)) if (draft[k] !== saved[k]) out.push({ key: k, sec })
  for (const n of NOTIFY) if (draft.notify[n.key] !== saved.notify[n.key]) out.push({ key: `notify.${n.key}`, sec: 'notify' })
  draft.stages.forEach((s, i) => {
    const o = saved.stages[i]
    if (!o || s.label !== o.label || s.prob !== o.prob) out.push({ key: `stage.${s.key}`, sec: 'pipeline' })
  })
  return out
}

function validate(d) {
  const e = {}
  if (!d.first.trim()) e.first = 'Add your first name'
  if (!d.last.trim()) e.last = 'Add your last name'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email.trim())) e.email = 'That doesn’t look like an email address'
  d.stages.forEach((s) => {
    if (!s.label.trim()) e[`stage.${s.key}`] = 'Give this stage a name'
  })
  return e
}

/* ---------------- small building blocks ---------------- */
function Card({ id, icon, title, sub, d, className = '', action, children }) {
  return (
    <section id={`set-${id}`} data-sec={id} className={`card fx-card set-card ${className}`} style={{ '--d': d }}>
      <header className="set-head rv" style={{ '--i': 0 }}>
        <span className="set-ic">
          <Icon name={icon} size={20} />
        </span>
        <div>
          <h2 className="fx-title sm">{title}</h2>
          {sub ? <small>{sub}</small> : null}
        </div>
        {action}
      </header>
      {children}
    </section>
  )
}

function Row({ i, icon, label, hint, className = '', children }) {
  return (
    <div className={`set-row rv ${className}`} style={{ '--i': i }}>
      {icon ? <span className="set-row-ic">{typeof icon === 'string' ? <Icon name={icon} size={18} /> : icon}</span> : null}
      <div className="set-row-text">
        <b>{label}</b>
        {hint ? <small>{hint}</small> : null}
      </div>
      <div className="set-row-ctl">{children}</div>
    </div>
  )
}

function Avatar({ d, size }) {
  const [broken, setBroken] = useState('')
  const show = d.photo && broken !== d.photo
  return (
    <span className="photo" style={{ width: size, height: size, '--hue': d.hue, fontSize: size * 0.34 }}>
      {show ? <img src={d.photo} alt="" draggable="false" onError={() => setBroken(d.photo)} /> : initials(`${d.first || '?'} ${d.last}`)}
    </span>
  )
}

/** Monochrome marks for the integrations list. */
function Mark({ id }) {
  if (id === 'whatsapp') return <AppMark id="whatsapp" size={22} />
  const body = {
    gmail: <path d="M3.5 7.3v9.4c0 1 .8 1.8 1.8 1.8h2.2v-7.3l4.5 3.4 4.5-3.4v7.3h2.2c1 0 1.8-.8 1.8-1.8V7.3c0-1.4-1.6-2.2-2.8-1.4L12 10.2 6.3 5.9c-1.2-.8-2.8 0-2.8 1.4Z" />,
    slack: <path d="M9.5 3.5v7M3.5 14.5h7M14.5 20.5v-7M20.5 9.5h-7M14.5 3.5V6M3.5 9.5H6M9.5 20.5V18M20.5 14.5H18" strokeWidth="2.3" />,
    calendly: (
      <>
        <circle cx="12" cy="12" r="8.5" />
        <path d="M15.3 9.4a4.2 4.2 0 1 0 0 5.2" />
      </>
    ),
    zoom: <path d="M3.5 8.5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2v-7Zm12 2.3 5-3.1v8.6l-5-3.1" />,
  }[id]
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {body}
    </svg>
  )
}

/* ---------------- Account ---------------- */
function AccountSection({ draft, set, errors, firstRef }) {
  const { toast } = useApp()
  const [picker, setPicker] = useState(false)
  const file = useRef(null)

  const onFile = (e) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    if (!f.type.startsWith('image/')) {
      toast('That isn’t an image', 'Pick a JPG, PNG or WebP file.', { icon: 'image' })
      return
    }
    const url = URL.createObjectURL(f)
    const img = new Image()
    img.onload = () => {
      // square-crop and shrink to 256px so it stays light enough to keep
      const s = 256
      const c = document.createElement('canvas')
      c.width = s
      c.height = s
      const k = Math.max(s / img.width, s / img.height)
      c.getContext('2d').drawImage(img, (s - img.width * k) / 2, (s - img.height * k) / 2, img.width * k, img.height * k)
      URL.revokeObjectURL(url)
      set({ photo: c.toDataURL('image/jpeg', 0.86) })
      setPicker(false)
      toast('Photo ready', 'Save your changes to use it everywhere.', { icon: 'image' })
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      toast('Couldn’t read that image', 'Try a different file.', { icon: 'image' })
    }
    img.src = url
  }

  const field = (key, label, type = 'text', extra = {}) => (
    <label className={`field ${errors[key] ? 'bad' : ''}`}>
      <span>{label}</span>
      <input ref={key === 'first' ? firstRef : undefined} type={type} value={draft[key]} onChange={(e) => set({ [key]: e.target.value })} aria-invalid={Boolean(errors[key])} {...extra} />
      {errors[key] ? <small className="err">{errors[key]}</small> : null}
    </label>
  )

  return (
    <Card id="account" icon="user" title="Account" sub="How clients and teammates see you" d="60ms" className="tall">
      <div className="set-acct rv" style={{ '--i': 1 }}>
        <button type="button" className="set-acct-photo" onClick={() => setPicker(true)} aria-label="Change photo">
          <Avatar d={draft} size={64} />
          <i>
            <Icon name="edit" size={12} stroke={2} />
          </i>
        </button>
        <div className="set-acct-id">
          <b>
            {draft.first || 'Your'} {draft.last || 'name'}
          </b>
          <small>{draft.email}</small>
        </div>
        <div className="anchor">
          <button type="button" className="btn tiny solid" onClick={() => setPicker((o) => !o)} aria-expanded={picker}>
            Change photo
          </button>
          <Popover open={picker} onClose={() => setPicker(false)} className="set-photo-pop">
            <MenuItem icon="upload" onClick={() => file.current?.click()}>
              Upload a photo
            </MenuItem>
            {draft.photo ? (
              <MenuItem
                icon="user"
                onClick={() => {
                  set({ photo: '' })
                  setPicker(false)
                }}
              >
                Use my initials
              </MenuItem>
            ) : null}
            {draft.photo !== TEAM.me.photo ? (
              <MenuItem
                icon="replay"
                onClick={() => {
                  set({ photo: TEAM.me.photo })
                  setPicker(false)
                }}
              >
                Restore original photo
              </MenuItem>
            ) : null}
            <div className="set-tints">
              <small>Initials colour</small>
              <div>
                {TINTS.map((h) => (
                  <button
                    key={h}
                    type="button"
                    className={`set-tint ${draft.hue === h ? 'on' : ''}`}
                    style={{ '--hue': h }}
                    onClick={() => set({ hue: h })}
                    aria-label={`Tint ${h}`}
                    aria-pressed={draft.hue === h}
                  />
                ))}
              </div>
            </div>
          </Popover>
        </div>
        <input ref={file} type="file" accept="image/*" hidden onChange={onFile} />
      </div>

      <div className="set-fields rv" style={{ '--i': 2 }}>
        {field('first', 'First name', 'text', { autoComplete: 'given-name' })}
        {field('last', 'Last name', 'text', { autoComplete: 'family-name' })}
        {field('title', 'Job title')}
        {field('team', 'Team')}
        {field('email', 'Work email', 'email', { autoComplete: 'email' })}
        {field('phone', 'Phone', 'tel', { autoComplete: 'tel' })}
        {field('city', 'Based in')}
        <label className="field">
          <span>Territory</span>
          <select value={draft.territory} onChange={(e) => set({ territory: e.target.value })}>
            {REGIONS.map((r) => (
              <option key={r.key} value={r.key}>
                {r.label}
              </option>
            ))}
          </select>
        </label>
        <label className="field set-wide">
          <span>About you</span>
          <textarea value={draft.bio} maxLength={280} rows={3} onChange={(e) => set({ bio: e.target.value })} />
          <small>{draft.bio.length}/280 · shown on your profile</small>
        </label>
      </div>
    </Card>
  )
}

/* ---------------- Appearance (applies instantly) ---------------- */
const THEMES = [
  { key: 'light', label: 'Light', hint: 'Bright and airy', icon: 'sun' },
  { key: 'dark', label: 'Dark', hint: 'Easy on late nights', icon: 'moon' },
]

function AppearanceSection() {
  const { theme, switchTheme, reduceMotion, setReduceMotion, replayIntro, openModal, toast } = useApp()
  return (
    <Card id="appearance" icon="sun" title="Appearance" sub="Applies straight away — press T anywhere to flip" d="120ms">
      <div className="set-themes rv" style={{ '--i': 1 }} role="radiogroup" aria-label="Theme">
        {THEMES.map((t) => (
          <button
            key={t.key}
            type="button"
            role="radio"
            aria-checked={theme === t.key}
            className={`set-theme ${theme === t.key ? 'on' : ''}`}
            onClick={(e) => switchTheme(t.key, e.clientX || e.clientY ? { x: e.clientX, y: e.clientY } : undefined)}
          >
            <span className="set-theme-ic">
              <Icon name={t.icon} size={20} />
            </span>
            <b>{t.label}</b>
            <small>{t.hint}</small>
            <em>
              <Icon name="check" size={13} stroke={2.4} />
            </em>
          </button>
        ))}
      </div>
      <div className="set-list">
        <Row i={2} icon="sparkle" label="Reduce motion" hint="Turn off entrance and hover animations">
          <Toggle
            on={reduceMotion}
            label="Reduce motion"
            onChange={(v) => {
              setReduceMotion(v)
              toast(v ? 'Motion reduced' : 'Motion is back', v ? 'Pages now appear without animation.' : 'Entrances and hovers animate again.', { icon: 'sparkle' })
            }}
          />
        </Row>
        <Row i={3} icon="play" label="Opening animation" hint="Watch the intro that plays on load">
          <button type="button" className="btn tiny" onClick={replayIntro}>
            <Icon name="replay" size={14} />
            Replay
          </button>
        </Row>
        <Row i={4} icon="keyboard" label="Keyboard shortcuts" hint="⌘K, 1–9, D, L, N and more">
          <button type="button" className="btn tiny" onClick={() => openModal('shortcuts')}>
            View all
          </button>
        </Row>
      </div>
    </Card>
  )
}

/* ---------------- Notifications ---------------- */
function NotifySection({ draft, set }) {
  const allOff = NOTIFY.every((n) => !draft.notify[n.key])
  const on = NOTIFY.filter((n) => draft.notify[n.key]).length
  return (
    <Card
      id="notify"
      icon="bell"
      title="Notifications"
      sub={allOff ? 'Everything is muted' : `${on} of ${NOTIFY.length} alerts on`}
      d="180ms"
      action={
        <button
          type="button"
          className={`fx-round soft sm set-mute ${allOff ? 'on' : ''}`}
          onClick={() => set({ notify: Object.fromEntries(NOTIFY.map((n) => [n.key, allOff])) })}
          aria-label={allOff ? 'Turn all alerts on' : 'Mute all alerts'}
          title={allOff ? 'Turn all alerts on' : 'Mute all alerts'}
        >
          <Icon name={allOff ? 'bellOff' : 'bell'} size={16} />
        </button>
      }
    >
      <div className="set-list">
        {NOTIFY.map((n, i) => (
          <Row key={n.key} i={i + 1} icon={n.icon} label={n.label} hint={n.hint}>
            <Toggle on={draft.notify[n.key]} label={n.label} onChange={(v) => set({ notify: { ...draft.notify, [n.key]: v } })} />
          </Row>
        ))}
      </div>
    </Card>
  )
}

/* ---------------- Integrations (apply instantly) ---------------- */
function IntegrationsSection() {
  const { toast } = useApp()
  const { log } = useCrm()
  const conn = useStore(integrationStore)
  const [pending, setPending] = useState({})
  const timers = useRef([])
  useEffect(() => {
    const list = timers.current
    return () => list.forEach((t) => window.clearTimeout(t))
  }, [])

  const flip = (it, on) => {
    if (!on) {
      integrationStore.set({ [it.key]: false })
      toast(`${it.name} disconnected`, 'Reconnect it any time.', { icon: 'link' })
      return
    }
    setPending((p) => ({ ...p, [it.key]: true }))
    timers.current.push(
      window.setTimeout(() => {
        setPending((p) => ({ ...p, [it.key]: false }))
        integrationStore.set({ [it.key]: true })
        toast(`${it.name} connected`, it.hint, { icon: 'check' })
        log({ icon: 'link', text: `connected ${it.name} to ${BRAND.short}` })
      }, 1100),
    )
  }
  const count = INTEGRATIONS.filter((it) => conn[it.key]).length

  return (
    <Card id="integrations" icon="link" title="Integrations" sub={`${count} of ${INTEGRATIONS.length} apps connected`} d="240ms">
      <div className="set-list">
        {INTEGRATIONS.map((it, i) => {
          const busy = pending[it.key]
          const on = conn[it.key]
          return (
            <Row
              key={it.key}
              i={i + 1}
              className={`set-int ${on ? 'on' : ''} ${busy ? 'busy' : ''}`}
              icon={<Mark id={it.key} />}
              label={
                <>
                  {it.name}
                  {busy ? <span className="fx-pill amber">Connecting…</span> : on ? <span className="fx-pill green">Connected</span> : null}
                </>
              }
              hint={it.hint}
            >
              <Toggle on={on || Boolean(busy)} label={`Connect ${it.name}`} onChange={(v) => !busy && flip(it, v)} />
            </Row>
          )
        })}
      </div>
    </Card>
  )
}

/* ---------------- Pipeline stages ---------------- */
function PipelineSection({ draft, set, saved, errors }) {
  const { deals } = useCrm()
  const open = useMemo(() => deals.filter(isOpen), [deals])
  const forecast = (stages) => open.reduce((a, d) => a + (d.value * (stages.find((s) => s.key === d.stage)?.prob ?? 0)) / 100, 0)
  const now = forecast(draft.stages)
  const before = forecast(saved.stages)
  const openStages = draft.stages.slice(0, 4)
  const rising = openStages.every((s, i) => i === 0 || s.prob > openStages[i - 1].prob)
  const isDefault = draft.stages.every((s, i) => s.label === DEFAULT_STAGES[i].label && s.prob === DEFAULT_STAGES[i].prob)
  const edit = (key, patch) => set({ stages: draft.stages.map((s) => (s.key === key ? { ...s, ...patch } : s)) })
  const money = (n) => formatMoney(n, draft.currency, true)

  return (
    <Card id="pipeline" icon="kanban" title="Pipeline" sub="Stage names and the win probability behind every forecast" d="300ms" className="span">
      <div className="set-stages">
        {draft.stages.map((s, i) => {
          const locked = s.key === 'won' || s.key === 'lost'
          const err = errors[`stage.${s.key}`]
          return (
            <div key={s.key} className={`set-stage ${s.key} rv ${err ? 'bad' : ''}`} style={{ '--i': i + 1 }}>
              <span className="set-stage-n">{i + 1}</span>
              <input
                type="text"
                className="set-stage-name"
                value={s.label}
                maxLength={24}
                placeholder="Stage name"
                aria-label={`Stage ${i + 1} name`}
                aria-invalid={Boolean(err)}
                title={err}
                onChange={(e) => edit(s.key, { label: e.target.value })}
              />
              <input
                type="range"
                className="set-range"
                min={0}
                max={100}
                step={5}
                value={s.prob}
                disabled={locked}
                style={{ '--v': `${s.prob}%` }}
                aria-label={`${s.label || `Stage ${i + 1}`} win probability`}
                onChange={(e) => edit(s.key, { prob: Number(e.target.value) })}
              />
              <span className="set-stage-pct">
                {locked ? <Icon name="lock" size={13} /> : null}
                {s.prob}%
              </span>
            </div>
          )
        })}
      </div>
      <div className="set-forecast rv" style={{ '--i': 8 }}>
        <div className="set-forecast-num">
          <small>Weighted forecast · {open.length} open deals</small>
          <strong>{money(now)}</strong>
          {Math.round(now) !== Math.round(before) ? (
            <span className={`fx-pill ${now > before ? 'green' : 'red'}`}>
              {now > before ? '+' : '−'}
              {money(Math.abs(now - before))} vs saved
            </span>
          ) : (
            <span className="fx-pill">Matches saved</span>
          )}
        </div>
        <p className={`set-forecast-note ${rising ? 'ok' : 'warn'}`}>
          <Icon name={rising ? 'check' : 'flag'} size={15} stroke={2} />
          {rising ? 'Probabilities rise stage by stage' : 'Later stages usually carry a higher probability'}
        </p>
        <button type="button" className="btn tiny" disabled={isDefault} onClick={() => set({ stages: DEFAULT_STAGES })}>
          <Icon name="refresh" size={14} />
          Reset to defaults
        </button>
      </div>
    </Card>
  )
}

/* ---------------- Currency & region ---------------- */
function RegionSection({ draft, set }) {
  const fy = FISCAL.find((f) => f.key === draft.fiscal) ?? FISCAL[0]
  return (
    <Card id="region" icon="globe" title="Currency & region" sub="Formats, calendars and where new leads land" d="360ms">
      <div className="set-list">
        <Row i={1} label="Display currency" hint="Your profile and forecasts">
          <Dropdown label="Display currency" value={draft.currency} options={CURRENCIES} onChange={(v) => set({ currency: v })} />
        </Row>
        <Row i={2} label="Language" hint="Menus, emails and quote templates">
          <Dropdown label="Language" value={draft.language} options={LANGUAGES} onChange={(v) => set({ language: v })} />
        </Row>
        <Row i={3} label="Week starts on" hint="Calendar and weekly targets">
          <Segmented label="Week starts on" size="sm" items={WEEK} value={draft.weekStart} onChange={(v) => set({ weekStart: v })} />
        </Row>
        <Row i={4} label="Fiscal year starts" hint="Quarters and annual quotas follow it">
          <Segmented label="Fiscal year starts" size="sm" items={FISCAL} value={draft.fiscal} onChange={(v) => set({ fiscal: v })} />
        </Row>
        <Row i={5} label="Default region" hint="Where unassigned leads are routed">
          <Dropdown label="Default region" value={draft.region} options={REGIONS} onChange={(v) => set({ region: v })} />
        </Row>
      </div>
      <p className="set-preview rv" style={{ '--i': 6 }}>
        <Icon name="sparkle" size={16} />
        <span>
          {draft.currency === 'USD' ? (
            <>
              Amounts show as <b>$48,200</b>
            </>
          ) : (
            <>
              A <b>$48,200</b> deal shows as <b>{formatMoney(48200, draft.currency)}</b>
            </>
          )}{' '}
          · Q1 runs{' '}
          <b>
            {MONTHS[fy.month]} – {MONTHS[(fy.month + 2) % 12]}
          </b>
        </span>
      </p>
    </Card>
  )
}

/* ---------------- Security & sessions (apply instantly) ---------------- */
function SecuritySection() {
  const { toast } = useApp()
  const sec = useStore(securityStore)
  const [leaving, setLeaving] = useState([])
  const timers = useRef([])
  useEffect(() => {
    const list = timers.current
    return () => list.forEach((t) => window.clearTimeout(t))
  }, [])

  const end = (ids) => {
    setLeaving((l) => [...l, ...ids])
    timers.current.push(
      window.setTimeout(() => {
        securityStore.set((st) => ({ sessions: st.sessions.filter((x) => !ids.includes(x.id)) }))
        setLeaving((l) => l.filter((x) => !ids.includes(x)))
      }, 380),
    )
  }
  const others = sec.sessions.filter((s) => !s.current && !leaving.includes(s.id))

  return (
    <Card id="security" icon="shield" title="Security" sub={sec.twoFactor ? 'Two-factor is on — nice' : 'Two-factor is off'} d="420ms">
      <div className="set-list">
        <Row i={1} icon="lock" label="Two-factor authentication" hint={sec.twoFactor ? 'On — codes from your authenticator app' : 'Off — we recommend turning this on'}>
          <Toggle
            on={sec.twoFactor}
            label="Two-factor authentication"
            onChange={(v) => {
              securityStore.set({ twoFactor: v })
              toast(v ? 'Two-factor turned on' : 'Two-factor turned off', v ? 'You’ll need a code on new devices.' : 'Your account is easier to get into now.', { icon: 'shield' })
            }}
          />
        </Row>
        <Row i={2} icon="bell" label="New sign-in alerts" hint="Email me when a new device signs in">
          <Toggle on={sec.alerts} label="New sign-in alerts" onChange={(v) => securityStore.set({ alerts: v })} />
        </Row>
      </div>
      <div className="set-sub rv" style={{ '--i': 3 }}>
        <h3>Active sessions</h3>
        <button
          type="button"
          className="btn tiny"
          disabled={others.length === 0}
          onClick={() => {
            end(others.map((s) => s.id))
            toast('Signed out everywhere else', `${plural(others.length, 'session')} ended`, { icon: 'shield' })
          }}
        >
          Sign out others
        </button>
      </div>
      <ul className="set-sessions">
        {sec.sessions.map((s, i) => (
          <li key={s.id} className={leaving.includes(s.id) ? 'leaving' : ''} style={{ '--r': i }}>
            <span className="set-sess-ic">
              <Icon name={s.icon} size={17} />
            </span>
            <div>
              <b>{s.device}</b>
              <small>
                {s.place} · {s.current ? 'This device' : s.when}
              </small>
            </div>
            {s.current ? (
              <span className="fx-pill green">Current</span>
            ) : (
              <button
                type="button"
                className="fx-round soft sm"
                onClick={() => {
                  end([s.id])
                  toast('Session signed out', `${s.device} · ${s.place}`, { icon: 'lock' })
                }}
                aria-label={`Sign out ${s.device}`}
                title="Sign out"
              >
                <Icon name="logout" size={15} />
              </button>
            )}
          </li>
        ))}
      </ul>
    </Card>
  )
}

/* ---------------- Danger zone ---------------- */
function DangerSection({ onReset }) {
  const { toast, openModal } = useApp()
  const { deals, leads, quotes } = useCrm()
  const { stages } = useStore(workspaceStore)
  const [confirm, setConfirm] = useState(false)
  const [typed, setTyped] = useState('')
  const [armed, setArmed] = useState(false)
  const armT = useRef(0)
  useEffect(() => () => window.clearTimeout(armT.current), [])
  const close = () => {
    setConfirm(false)
    setTyped('')
  }
  // reset asks twice: the first click arms it for a few seconds
  const reset = () => {
    window.clearTimeout(armT.current)
    if (!armed) {
      setArmed(true)
      armT.current = window.setTimeout(() => setArmed(false), 3500)
      return
    }
    setArmed(false)
    onReset()
  }

  const exportCsv = () => {
    const stageName = (key) => stages.find((s) => s.key === key)?.label ?? key
    const head = ['Deal', 'Title', 'Company', 'Owner', 'Stage', 'Value (USD)', 'Created', 'Closed']
    const rows = deals.map((d) => [d.id, d.title, d.company, TEAM[d.owner]?.name ?? d.owner, stageName(d.stage), d.value, isoDay(dayToDate(d.created)), d.closed == null ? '' : isoDay(dayToDate(d.closed))])
    const csv = [head, ...rows].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `jet-deals-${isoDay(new Date())}.csv`
    document.body.appendChild(a)
    a.click()
    a.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 2000)
    toast('Export ready', `${deals.length} deals · ${a.download}`, { icon: 'download' })
  }

  const items = [
    { key: 'export', icon: 'download', title: 'Export your data', body: `Download all ${deals.length} deals as a CSV file.`, btn: 'Export CSV' },
    {
      key: 'reset',
      icon: 'refresh',
      title: 'Reset profile & settings',
      body: 'Back to the original details, stages, alerts and apps.',
      btn: armed ? 'Click to confirm' : 'Reset…',
      danger: armed,
    },
    { key: 'logout', icon: 'logout', title: 'Log out', body: 'End your session on this device.', btn: 'Log out…' },
    { key: 'delete', icon: 'trash', title: 'Delete workspace', body: 'Permanently remove every deal, lead, quote and file.', btn: 'Delete…', danger: true },
  ]

  const act = (key) => {
    if (key === 'export') exportCsv()
    else if (key === 'reset') reset()
    else if (key === 'logout') openModal('logout')
    else if (key === 'delete') setConfirm(true)
  }

  return (
    <Card id="danger" icon="trash" title="Danger zone" sub="Careful — some of these can’t be undone" d="480ms" className="danger">
      <div className="set-danger">
        {items.map((it, i) => (
          <div key={it.key} className={`set-danger-item rv ${it.danger ? 'red' : ''}`} style={{ '--i': i + 1 }}>
            <span className="set-row-ic">
              <Icon name={it.icon} size={18} />
            </span>
            <div className="set-row-text">
              <b>{it.title}</b>
              <small>{it.body}</small>
            </div>
            <button type="button" className={`btn tiny ${it.danger ? 'danger' : ''}`} onClick={() => act(it.key)}>
              {it.btn}
            </button>
          </div>
        ))}
      </div>
      <Modal
        open={confirm}
        onClose={close}
        title={`Delete ${BRAND.short} Sales?`}
        sub="This can’t be undone."
        width={440}
        footer={
          <>
            <button type="button" className="btn lg" onClick={close}>
              Cancel
            </button>
            <button
              type="button"
              className="btn lg set-delete-btn"
              disabled={typed.trim() !== 'DELETE'}
              onClick={() => {
                close()
                toast('Deletion requested', 'We emailed a confirmation link — nothing is removed until you click it.', { icon: 'trash' })
              }}
            >
              Delete workspace
            </button>
          </>
        }
      >
        <div className="form">
          <p className="set-modal-p">
            You’d lose <b>{deals.length} deals</b>, <b>{leads.length} leads</b> and <b>{quotes.length} quotes</b>, plus every note, file and recording.
          </p>
          <label className="field">
            <span>
              Type <b>DELETE</b> to confirm
            </span>
            <input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="DELETE" autoComplete="off" />
          </label>
        </div>
      </Modal>
    </Card>
  )
}

/* ================================================================== */
export default function Settings() {
  const { toast } = useApp()
  const { log, params } = useCrm()
  const savedProfile = useStore(profileStore)
  const savedWs = useStore(workspaceStore)
  const saved = useMemo(() => ({ ...pick(savedProfile, PROFILE_FIELDS), ...pick(savedWs, WORKSPACE_FIELDS) }), [savedProfile, savedWs])
  const [draft, setDraft] = useState(saved)
  const set = useCallback((patch) => setDraft((d) => ({ ...d, ...patch })), [])
  const changes = useMemo(() => diff(draft, saved), [draft, saved])
  const errors = useMemo(() => validate(draft), [draft])
  const nErr = Object.keys(errors).length
  const dirty = changes.length > 0
  const dirtySecs = [...new Set(changes.map((c) => c.sec))]
  const firstRef = useRef(null)

  /* ---------- save / discard ---------- */
  const save = (e) => {
    if (!dirty) return
    if (nErr) {
      toast('Almost there', `Fix ${plural(nErr, 'field')} before saving.`, { icon: 'flag' })
      return
    }
    profileStore.set(pick(draft, PROFILE_FIELDS))
    workspaceStore.set(pick(draft, WORKSPACE_FIELDS))
    toast('Settings saved', `${plural(changes.length, 'change')} · ${dirtySecs.map(sectionLabel).join(', ')}`, { icon: 'check' })
    if (dirtySecs.includes('account')) log({ icon: 'user', text: 'updated their profile' })
    if (dirtySecs.includes('pipeline')) log({ icon: 'kanban', text: 'updated the pipeline stages' })
    if (e?.currentTarget) burstFrom(e, { count: 26 })
  }
  const resetAll = () => {
    profileStore.set(PROFILE_DEFAULT)
    workspaceStore.set(WORKSPACE_DEFAULT)
    integrationStore.set(INTEGRATIONS_DEFAULT)
    setDraft({ ...pick(PROFILE_DEFAULT, PROFILE_FIELDS), ...WORKSPACE_DEFAULT })
    toast('Back to defaults', 'Your profile and workspace settings were reset.', { icon: 'refresh' })
  }
  const discard = () => {
    if (!dirty) return
    setDraft(saved)
    toast('Changes discarded', `${plural(changes.length, 'change')} undone`, { icon: 'refresh' })
  }

  // ⌘S / Ctrl+S saves from anywhere on the page
  const saveRef = useRef(save)
  useEffect(() => {
    saveRef.current = save
  })
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault()
        saveRef.current()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  /* ---------- section nav + scroll spy ---------- */
  const [active, setActive] = useState(params?.section ?? 'account')
  const [nav, thumb] = useSlider(`[data-key="${active}"]`, true)
  const grid = useRef(null)
  const lock = useRef(false)
  const lockT = useRef(0)
  // while a click-scroll glides, the scroll spy keeps quiet
  const holdSpy = () => {
    lock.current = true
    window.clearTimeout(lockT.current)
    lockT.current = window.setTimeout(() => {
      lock.current = false
    }, 900)
  }

  const jump = (key) => {
    setActive(key)
    holdSpy()
    document.getElementById(`set-${key}`)?.scrollIntoView({ behavior: prefersReduced() ? 'auto' : 'smooth', block: 'start' })
  }

  useEffect(() => {
    const seen = new Map()
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => (en.isIntersecting ? seen.set(en.target.dataset.sec, en.target) : seen.delete(en.target.dataset.sec)))
        if (lock.current || !seen.size) return
        // the band can cross two cards side by side, or a tall card and the one next to it:
        // the card that starts lowest is the one being read (ties go to the earlier section)
        let best = null
        for (const s of SECTIONS) {
          const el = seen.get(s.key)
          if (el && (!best || el.offsetTop > best.offsetTop)) best = { key: s.key, offsetTop: el.offsetTop }
        }
        if (best) setActive(best.key)
      },
      { rootMargin: '-28% 0px -62% 0px' },
    )
    grid.current?.querySelectorAll('[data-sec]').forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [])

  // on narrow screens the nav is a scrolling row — keep the active tab in view
  useEffect(() => {
    const n = nav.current
    if (!n || n.scrollWidth <= n.clientWidth + 1) return
    const b = n.querySelector(`[data-key="${active}"]`)
    if (b) n.scrollTo({ left: b.offsetLeft - 16, behavior: prefersReduced() ? 'auto' : 'smooth' })
  }, [active, nav])

  // “Edit profile” on the Profile page lands here with { section: 'account' }
  useEffect(() => {
    const sec = params?.section
    if (!sec) return undefined
    const t = window.setTimeout(() => {
      setActive(sec)
      lock.current = true
      lockT.current = window.setTimeout(() => {
        lock.current = false
      }, 900)
      document.getElementById(`set-${sec}`)?.scrollIntoView({ behavior: prefersReduced() ? 'auto' : 'smooth', block: 'start' })
      if (sec === 'account') firstRef.current?.focus({ preventScroll: true })
    }, 700)
    return () => window.clearTimeout(t)
  }, [params])

  return (
    <>
      <PageHead title="Settings" sub={`Your profile, your workspace and how ${BRAND.short} feels.`}>
        <button type="button" className="btn lg" onClick={discard} disabled={!dirty}>
          Discard
        </button>
        <button type="button" className="btn solid lg" onClick={save} disabled={!dirty || nErr > 0}>
          <Icon name="check" size={17} stroke={2} />
          Save changes
        </button>
      </PageHead>

      <div className="set-layout">
        <nav className="card fx-card set-nav" ref={nav} aria-label="Settings sections" style={{ '--d': '0ms' }}>
          <span className="set-nav-thumb" ref={thumb} />
          {SECTIONS.map((s, i) => (
            <button
              key={s.key}
              type="button"
              data-key={s.key}
              className={`rv ${active === s.key ? 'on' : ''}`}
              style={{ '--i': i }}
              aria-current={active === s.key ? 'true' : undefined}
              onClick={() => jump(s.key)}
            >
              <Icon name={s.icon} size={18} />
              <span>{s.label}</span>
              {dirtySecs.includes(s.key) ? <i className="set-nav-dot" title="Unsaved changes" /> : null}
            </button>
          ))}
        </nav>

        <div className="set-main">
          <div className="set-grid" ref={grid}>
            <AccountSection draft={draft} set={set} errors={errors} firstRef={firstRef} />
            <AppearanceSection />
            <NotifySection draft={draft} set={set} />
            <IntegrationsSection />
            <RegionSection draft={draft} set={set} />
            <PipelineSection draft={draft} set={set} saved={saved} errors={errors} />
            <SecuritySection />
            <DangerSection onReset={resetAll} />
          </div>

          <div className={`set-bar ${dirty ? 'on' : ''}`} role="status" aria-hidden={!dirty}>
            <span className={`set-bar-dot ${nErr ? 'bad' : ''}`} />
            <div className="set-bar-text">
              <b>{dirty ? `${plural(changes.length, 'unsaved change')}` : 'All changes saved'}</b>
              <small>{nErr ? `Fix ${plural(nErr, 'field')} before saving` : dirtySecs.map(sectionLabel).join(' · ')}</small>
            </div>
            <kbd className="set-bar-kbd">⌘S</kbd>
            <button type="button" className="btn set-bar-discard" onClick={discard} tabIndex={dirty ? 0 : -1}>
              Discard
            </button>
            <button type="button" className="btn set-bar-save" onClick={save} disabled={nErr > 0} tabIndex={dirty ? 0 : -1}>
              <Icon name="check" size={16} stroke={2.2} />
              Save
            </button>
          </div>
        </div>
      </div>
    </>
  )
}
