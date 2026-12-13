import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import Icon from '../components/Icon'
import { MenuItem, Popover } from '../components/ui'
import { useApp } from '../lib/store'
import { useDockMagnify } from '../lib/dock'
import { SPRING, prefersReduced, unitScale } from '../lib/motion'
import { usd } from '../lib/format'
import { useCrm } from './store'
import { Face, BrandLogo } from './Marks'
import { stageOf } from './crm'
import { preloadPage } from './navigation'
import * as data from './data'
import { BRAND } from '../config'

/* ------------------------------------------------------------------
   The app frame, brought over from v22: the icon dock on the left,
   the ⌘K command palette and the boot intro — in Jet's colours.
   ------------------------------------------------------------------ */

/* ---------------- the dock ---------------- */

/** Sun and moon are the same drawing: a mask slides over the disc as the rays pull in. */
function SunMoon() {
  return (
    <svg className="sunmoon" width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <mask id="sm-mask">
        <rect width="24" height="24" fill="#fff" />
        <circle className="sm-bite" cx="17" cy="7" r="6" fill="#000" />
      </mask>
      <circle className="sm-disc" cx="12" cy="12" r="5" fill="currentColor" mask="url(#sm-mask)" />
      <g className="sm-rays" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
        <path d="M12 2.8v1.8M12 19.4v1.8M2.8 12h1.8M19.4 12h1.8M5.5 5.5l1.3 1.3M17.2 17.2l1.3 1.3M5.5 18.5l1.3-1.3M17.2 6.8l1.3-1.3" />
      </g>
    </svg>
  )
}

export function Rail({ views }) {
  const { replayIntro, theme, switchTheme, openModal, booting } = useApp()
  const { view, go, openPalette } = useCrm()
  const items = views.filter((v) => v.rail !== false)
  const nav = useRef(null)
  const ind = useRef(null)
  const from = useRef(null)
  const dock = useRef(null)
  useDockMagnify(dock)

  /* The peach disc lives inside the active button, so layout always centres it on
     its icon (and the dock's magnification scales it along with the icon). When
     the page changes it glides over from where it was (FLIP). */
  useLayoutEffect(() => {
    const d = ind.current
    const prev = from.current
    from.current = d ? d.getBoundingClientRect() : null
    if (!d || !prev || prefersReduced() || !d.animate) return
    const now = from.current
    const { kT } = unitScale(nav.current)
    const s = parseFloat(d.parentElement.style.scale) || 1
    const dx = (prev.left + prev.width / 2 - (now.left + now.width / 2)) / (kT * s)
    const dy = (prev.top + prev.height / 2 - (now.top + now.height / 2)) / (kT * s)
    if (Math.abs(dx) + Math.abs(dy) < 2) return
    const stretch = Math.min(0.3, Math.abs(dy) / 400)
    d.animate(
      [
        { transform: `translate(${dx}px, ${dy}px)` },
        { transform: `translate(${dx * 0.4}px, ${dy * 0.4}px) scale(${1 - stretch * 0.5}, ${1 + stretch})`, offset: 0.4 },
        { transform: 'none' },
      ],
      { duration: 620, easing: SPRING },
    )
  }, [view])

  /* Fill the window's height. CSS can't do this reliably inside the zoomed shell
     (browsers scale vh differently under zoom), so measure and calibrate instead. */
  useLayoutEffect(() => {
    const rail = dock.current
    const wide = window.matchMedia('(min-width: 681px)')
    const fit = () => {
      if (!wide.matches) {
        rail.style.removeProperty('height')
        return
      }
      const { kW } = unitScale(rail.parentElement)
      rail.style.height = `${Math.max(560, window.innerHeight / kW - 40)}px`
    }
    fit()
    // the shell's entrance animation scales it for a moment, so measure again once it has settled
    const later = [window.setTimeout(fit, 1300), window.setTimeout(fit, 4200)]
    window.addEventListener('resize', fit)
    wide.addEventListener?.('change', fit)
    return () => {
      later.forEach((t) => window.clearTimeout(t))
      window.removeEventListener('resize', fit)
      wide.removeEventListener?.('change', fit)
    }
  }, [])

  // remember where the disc is right before a click moves it (the dock may be magnified then)
  const leave = () => {
    if (ind.current) from.current = ind.current.getBoundingClientRect()
  }

  return (
    <aside className={`rail ${booting ? 'booting' : ''}`} ref={dock} aria-label="Sections">
      <button type="button" className="rail-logo" onClick={replayIntro} aria-label="Jet — replay intro" data-tip="Jet">
        <BrandLogo size={30} />
      </button>

      <nav className="rail-nav" ref={nav}>
        {items.map((r, i) => (
          <button
            key={r.id}
            type="button"
            data-rail={r.id}
            data-tip={i < 9 ? `${r.label}  ${i + 1}` : r.label}
            className={`rail-btn ${view === r.id ? 'on' : ''}`}
            style={{ '--i': i }}
            aria-label={r.label}
            aria-current={view === r.id ? 'page' : undefined}
            onPointerEnter={() => preloadPage(r.id)}
            onPointerDown={leave}
            onClick={() => go(r.id)}
          >
            {view === r.id ? <span className="rail-ind" ref={ind} aria-hidden="true" /> : null}
            <Icon name={r.icon} size={21} stroke={r.stroke ?? 1.6} />
          </button>
        ))}
      </nav>

      <div className="rail-foot">
        <button type="button" className="rail-btn rail-search" style={{ '--i': items.length }} data-tip="Search  ⌘K" aria-label="Open command palette" onClick={openPalette}>
          <Icon name="search" size={20} />
        </button>
        <button
          type="button"
          className={`rail-btn rail-theme ${theme === 'dark' ? 'night' : 'day'}`}
          style={{ '--i': items.length + 1 }}
          data-tip={theme === 'dark' ? 'Light mode  T' : 'Dark mode  T'}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          onClick={(e) => switchTheme(theme === 'dark' ? 'light' : 'dark', { x: e.clientX, y: e.clientY })}
        >
          <SunMoon />
        </button>
        <button type="button" className="rail-btn rail-out" style={{ '--i': items.length + 2 }} data-tip="Log out" aria-label="Log out" onClick={() => openModal('logout')}>
          <Icon name="logout" size={21} />
        </button>
      </div>
    </aside>
  )
}

/* ---------------- the top bar ---------------- */
const greeting = () => {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'
}

export function TopBar({ views }) {
  const { replayIntro, openModal, reduceMotion, setReduceMotion } = useApp()
  const { view, go, notifications, setNotifications, openPalette } = useCrm()
  const [open, setOpen] = useState(null)
  const close = useCallback(() => setOpen(null), [])
  const toggle = (k) => setOpen((o) => (o === k ? null : k))
  const unread = notifications.filter((n) => n.unread).length
  const page = views.find((v) => v.id === view)
  const today = new Date().toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'long' })

  return (
    <header className="fx-top">
      <div className="fx-hello">
        <small className="rv" style={{ '--i': 0 }}>
          {today}
        </small>
        <strong className="rv" style={{ '--i': 1 }}>
          {view === 'dashboard' ? (
            <>
              {greeting()}, {data.TEAM.me.name.split(' ')[0]} <span className="wave">👋</span>
            </>
          ) : (
            <>
              <Icon name={page?.icon ?? 'dots'} size={20} stroke={page?.stroke ?? 1.6} /> {page?.label}
            </>
          )}
        </strong>
      </div>

      <button type="button" className="fx-cmdk-pill" onClick={openPalette} aria-label="Search everything (⌘K)">
        <Icon name="search" size={19} />
        <span>Search deals, leads, pages…</span>
        <kbd>⌘K</kbd>
      </button>

      <div className="fx-tools">
        <div className="anchor">
          <button type="button" className={`fx-round ${open === 'bell' ? 'on' : ''}`} style={{ '--i': 0 }} onClick={() => toggle('bell')} aria-label="Notifications">
            <Icon name="bell" size={21} />
            {unread ? <i className="fx-dot" /> : null}
          </button>
          <Popover open={open === 'bell'} onClose={close} className="notif-pop">
            <div className="pop-head">
              <strong>Notifications</strong>
              <button type="button" className="link" disabled={!unread} onClick={() => setNotifications((n) => n.map((x) => ({ ...x, unread: false })))}>
                Mark all as read
              </button>
            </div>
            <div className="notif-list">
              {notifications.map((n, i) => (
                <button
                  key={n.id}
                  type="button"
                  className={`notif ${n.unread ? 'unread' : ''}`}
                  style={{ '--i': i }}
                  onClick={() => setNotifications((list) => list.map((x) => (x.id === n.id ? { ...x, unread: false } : x)))}
                >
                  <span className={`notif-ic ${n.tone}`}>
                    <Icon name={n.icon} size={16} stroke={2} />
                  </span>
                  <span className="notif-txt">
                    <strong>{n.title}</strong>
                    <small>{n.body}</small>
                  </span>
                  <em>{n.time}</em>
                </button>
              ))}
            </div>
          </Popover>
        </div>

        <div className="anchor">
          <button type="button" className={`fx-round ${open === 'gear' ? 'on' : ''}`} style={{ '--i': 1 }} onClick={() => toggle('gear')} aria-label="Quick settings">
            <Icon name="gear" size={21} className="fx-gear" />
          </button>
          <Popover open={open === 'gear'} onClose={close} className="fx-settings-pop">
            <div className="pop-head">
              <strong>Quick settings</strong>
            </div>
            <MenuItem icon="gear" onClick={() => (close(), go('settings'))}>
              All settings
            </MenuItem>
            <MenuItem icon="replay" onClick={() => (close(), replayIntro())}>
              Replay intro animation
            </MenuItem>
            <MenuItem icon="keyboard" onClick={() => (close(), openModal('shortcuts'))}>
              Keyboard shortcuts
            </MenuItem>
            <MenuItem icon={reduceMotion ? 'check' : 'sparkle'} onClick={() => setReduceMotion(!reduceMotion)}>
              {reduceMotion ? 'Reduced motion is on' : 'Reduce motion'}
            </MenuItem>
          </Popover>
        </div>

        <div className="anchor">
          <button type="button" className={`fx-me ${open === 'me' ? 'on' : ''}`} onClick={() => toggle('me')} aria-label="Account menu">
            <Face id="me" size={58} />
          </button>
          <Popover open={open === 'me'} onClose={close} className="user-pop">
            <div className="user-card">
              <Face id="me" size={44} />
              <div>
                <strong>{data.TEAM.me.name}</strong>
                <small>{data.TEAM.me.role}</small>
              </div>
            </div>
            <MenuItem icon="user" onClick={() => (close(), go('profile'))}>
              My profile
            </MenuItem>
            <MenuItem icon="bookmark" onClick={() => (close(), go('saved'))}>
              Saved items
            </MenuItem>
            <MenuItem icon="gear" onClick={() => (close(), go('settings'))}>
              Settings
            </MenuItem>
            <hr />
            <MenuItem icon="logout" tone="danger" onClick={() => (close(), openModal('logout'))}>
              Log out
            </MenuItem>
          </Popover>
        </div>
      </div>
    </header>
  )
}

/* ---------------- ⌘K command palette ---------------- */

/** Fuzzy match: letters in order, anywhere. Returns matched indices, or null. */
function fuzzy(query, text) {
  const q = query.toLowerCase()
  const t = text.toLowerCase()
  const hits = []
  let from = 0
  for (const ch of q) {
    if (ch === ' ') continue
    const at = t.indexOf(ch, from)
    if (at < 0) return null
    hits.push(at)
    from = at + 1
  }
  return hits
}

function Marked({ text, hits }) {
  if (!hits?.length) return text
  const set = new Set(hits)
  return [...text].map((ch, i) => (set.has(i) ? <mark key={i}>{ch}</mark> : <span key={i}>{ch}</span>))
}

export function CommandPalette({ views }) {
  const app = useApp()
  const { theme, switchTheme, replayIntro, reduceMotion, setReduceMotion, toast, openModal } = app
  const { paletteOpen, closePalette, go, view, openFx, addMember, deals, leads, clients, quotes } = useCrm()
  const [phase, setPhase] = useState('closed')
  const [query, setQuery] = useState('')
  const [index, setIndex] = useState(0)
  const input = useRef(null)
  const list = useRef(null)
  const glow = useRef(null)
  const lastFocus = useRef(null)

  /* keep the panel mounted while it plays its exit */
  useEffect(() => {
    if (paletteOpen) {
      lastFocus.current = document.activeElement
      const t = window.setTimeout(() => {
        setQuery('')
        setIndex(0)
        setPhase('open')
      }, 0)
      return () => window.clearTimeout(t)
    }
    const t = window.setTimeout(() => setPhase((p) => (p === 'open' ? 'leaving' : p)), 0)
    const t2 = window.setTimeout(() => {
      setPhase('closed')
      lastFocus.current?.focus?.({ preventScroll: true })
    }, 190)
    return () => {
      window.clearTimeout(t)
      window.clearTimeout(t2)
    }
  }, [paletteOpen])

  useEffect(() => {
    if (phase === 'open') input.current?.focus()
  }, [phase])

  const railViews = views.filter((v) => v.rail !== false)
  const commands = useMemo(
    () => [
      ...views.map((p) => {
        const n = railViews.indexOf(p)
        return { id: `go-${p.id}`, group: 'Go to', icon: p.icon, stroke: p.stroke, label: p.label, hint: p.hint, keys: n >= 0 && n < 9 ? String(n + 1) : null, current: view === p.id, run: () => go(p.id) }
      }),
      { id: 'new-deal', group: 'Create', icon: 'kanban', label: 'New deal', hint: 'Add a deal to the pipeline', keys: 'D', run: () => openFx('deal') },
      { id: 'new-lead', group: 'Create', icon: 'leads', label: 'Add lead', hint: 'Capture a new lead', keys: 'L', run: () => openFx('lead') },
      { id: 'new-task', group: 'Create', icon: 'checkSquare', label: 'New task', hint: 'Call, email, meeting or to-do', run: () => openFx('task') },
      { id: 'new-quote', group: 'Create', icon: 'receipt', label: 'New quote', hint: 'Draft a proposal', keys: 'N', run: () => openFx('quote') },
      { id: 'new-meeting', group: 'Create', icon: 'calendar', label: 'Book a meeting', hint: 'With a Google Meet link', run: () => openFx('meeting', { day: 0, slot: 's8' }) },
      { id: 'new-note', group: 'Create', icon: 'doc', label: 'New note', hint: 'Meeting notes and ideas', run: () => openFx('note') },
      { id: 'theme', group: 'Actions', icon: theme === 'dark' ? 'sun' : 'moon', label: theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode', hint: 'Change the whole workspace theme', keys: 'T', run: () => switchTheme(theme === 'dark' ? 'light' : 'dark') },
      { id: 'member', group: 'Actions', icon: 'users', label: 'Add member', hint: 'Invite the next teammate', run: () => addMember() },
      { id: 'intro', group: 'Actions', icon: 'sparkle', label: 'Replay intro', hint: 'Watch the opening again', run: replayIntro },
      { id: 'keys', group: 'Actions', icon: 'keyboard', label: 'Keyboard shortcuts', hint: 'Every shortcut in one list', keys: '?', run: () => openModal('shortcuts') },
      {
        id: 'motion',
        group: 'Actions',
        icon: 'bolt',
        label: reduceMotion ? 'Turn animations on' : 'Reduce motion',
        hint: 'Entrance and hover animations',
        run: () => {
          setReduceMotion(!reduceMotion)
          toast(reduceMotion ? 'Animations on' : 'Motion reduced', reduceMotion ? 'The full choreography is back.' : 'Entrance and hover animations are off.', { icon: 'bolt' })
        },
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [views, view, go, openFx, theme, switchTheme, addMember, replayIntro, reduceMotion, setReduceMotion, toast, openModal],
  )

  /* records only show up once you type: deals, leads, clients and quotes */
  const records = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (q.length < 2) return []
    const has = (s) => s.toLowerCase().includes(q)
    return [
      ...deals.filter((d) => has(d.company) || has(d.title) || has(d.id)).slice(0, 4).map((d) => ({ id: `d-${d.id}`, group: 'Deals', icon: 'kanban', label: `${d.company} · ${d.title}`, hint: `${d.id} · ${stageOf(d.stage).label} · ${usd(d.value)}`, run: () => go('pipeline') })),
      ...leads.filter((l) => has(l.name) || has(l.company)).slice(0, 3).map((l) => ({ id: `l-${l.id}`, group: 'Leads', icon: 'leads', label: l.name, hint: `${l.company} · score ${l.score}`, run: () => go('leads') })),
      ...clients.filter((c) => has(c.name) || has(c.contact)).slice(0, 3).map((c) => ({ id: `c-${c.id}`, group: 'Clients', icon: 'users', label: c.name, hint: `Client · ${c.contact}`, run: () => go('clients') })),
      ...quotes.filter((x) => has(x.title) || has(x.id) || has(x.client)).slice(0, 3).map((x) => ({ id: `q-${x.id}`, group: 'Quotes', icon: 'receipt', label: x.title, hint: `${x.id} · ${x.client} · ${usd(x.amount)}`, run: () => go('quotes') })),
    ]
  }, [query, deals, leads, clients, quotes, go])

  const shown = useMemo(() => {
    const q = query.trim()
    if (!q) return commands.map((it) => ({ ...it, hits: null }))
    const cmds = commands
      .map((it) => ({ ...it, hits: fuzzy(q, it.label) }))
      .filter((it) => it.hits)
      .sort((a, b) => a.hits[a.hits.length - 1] - a.hits[0] - (b.hits[b.hits.length - 1] - b.hits[0]))
    return [...cmds, ...records.map((r) => ({ ...r, hits: null }))]
  }, [commands, records, query])

  const active = shown.length ? Math.min(index, shown.length - 1) : -1
  const activeId = active >= 0 ? shown[active].id : null

  /* the highlight glides between rows; the list scrolls to keep it in view */
  useLayoutEffect(() => {
    const row = list.current?.querySelector(`[data-row="${activeId}"]`)
    const g = glow.current
    if (!g) return
    if (!row) {
      g.style.opacity = 0
      return
    }
    g.style.opacity = 1
    g.style.height = `${row.offsetHeight}px`
    g.style.transform = `translateY(${row.offsetTop}px)`
    row.scrollIntoView({ block: 'nearest' })
  }, [activeId, phase, shown.length])

  if (phase === 'closed' && !paletteOpen) return null

  const choose = (it) => {
    closePalette()
    window.setTimeout(() => it.run(), 90)
  }

  const onKey = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      closePalette()
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      setIndex(shown.length ? (active + 1) % shown.length : 0)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setIndex(shown.length ? (active - 1 + shown.length) % shown.length : 0)
    } else if (e.key === 'Enter' && active >= 0) {
      e.preventDefault()
      choose(shown[active])
    }
  }

  return (
    <div className={`cmdk-wrap ${phase === 'leaving' ? 'leaving' : ''}`} onPointerDown={(e) => e.target === e.currentTarget && closePalette()}>
      <div className="cmdk" role="dialog" aria-modal="true" aria-label="Command palette">
        <label className="cmdk-search">
          <Icon name="search" size={19} />
          <input
            ref={input}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setIndex(0)
            }}
            onKeyDown={onKey}
            placeholder="Jump to a page, run an action or find a deal…"
            role="combobox"
            aria-expanded="true"
            aria-controls="cmdk-list"
            aria-activedescendant={activeId ? `cmdk-${activeId}` : undefined}
            aria-label="Search commands and records"
          />
          <kbd>esc</kbd>
        </label>
        <div className="cmdk-list" id="cmdk-list" role="listbox" ref={list}>
          <span className="cmdk-glow" ref={glow} />
          {shown.map((it, i) => {
            const head = i === 0 || shown[i - 1].group !== it.group ? it.group : null
            return (
              <div key={it.id} className="cmdk-item">
                {head ? <p className="cmdk-group">{head}</p> : null}
                <button
                  type="button"
                  id={`cmdk-${it.id}`}
                  role="option"
                  aria-selected={i === active}
                  data-row={it.id}
                  className={`cmdk-row ${i === active ? 'on' : ''}`}
                  style={{ '--i': i }}
                  onPointerMove={() => i !== active && setIndex(i)}
                  onClick={() => choose(it)}
                >
                  <span className="cmdk-ic">
                    <Icon name={it.icon} size={17} stroke={it.stroke ? Math.min(it.stroke, 3.4) : 1.6} />
                  </span>
                  <span className="cmdk-text">
                    <b>
                      <Marked text={it.label} hits={it.hits} />
                    </b>
                    <small>{it.hint}</small>
                  </span>
                  {it.current ? <span className="cmdk-here">Here</span> : null}
                  {it.keys ? <kbd>{it.keys}</kbd> : null}
                </button>
              </div>
            )
          })}
          {!shown.length ? <p className="cmdk-empty">Nothing matches “{query}”.</p> : null}
        </div>
        <footer className="cmdk-foot">
          <span>
            <kbd>↑</kbd>
            <kbd>↓</kbd> move
          </span>
          <span>
            <kbd>↵</kbd> open
          </span>
          <span className="cmdk-foot-end">
            <kbd>T</kbd> theme
          </span>
        </footer>
      </div>
    </div>
  )
}

/* ---------------- boot intro ----------------
   The logo draws itself on charcoal, flies into its place in the dock,
   and the whole workspace opens out of it in an expanding circle. */

/** Where an element will sit once its own and its ancestors' entrance animations
    have finished: they are fast-forwarded for the measurement and put straight back.
    (The shell opens from scale(.985) around its centre, and the page is thousands of
    pixels tall, so measuring mid-animation puts the dock logo 30–110px too low.) */
function restingRect(el) {
  const held = []
  for (let n = el; n; n = n.parentElement) {
    for (const a of n.getAnimations()) {
      const end = a.effect?.getComputedTiming().endTime
      if (a.currentTime == null || !Number.isFinite(end)) continue
      held.push([a, a.currentTime])
      a.currentTime = end
    }
  }
  const r = el.getBoundingClientRect()
  held.forEach(([a, t]) => (a.currentTime = t))
  return r
}

export function Boot() {
  const mark = useRef(null)
  const word = useRef(null)
  useLayoutEffect(() => {
    const app = document.querySelector('.fx-frame')
    const dock = document.querySelector('.rail-logo .fx-logo')
    if (!app || !dock || !mark.current) return undefined
    const box = app.getBoundingClientRect()
    // aim at the dock's logo where it will rest, so the hand-off is exact in place and size
    const d = restingRect(dock)
    const m = mark.current.getBoundingClientRect()
    const cx = d.left + d.width / 2
    const cy = d.top + d.height / 2
    const dx = cx - (m.left + m.width / 2)
    const dy = cy - (m.top + m.height / 2)
    const scale = d.width / m.width
    const R = Math.hypot(Math.max(cx, window.innerWidth - cx), Math.max(cy, window.innerHeight - cy)) + 60
    const at = `${cx - box.left}px ${cy - box.top}px`

    const anims = [
      app.animate({ clipPath: [`circle(0px at ${at})`, `circle(${R}px at ${at})`] }, { delay: 1020, duration: 1180, easing: 'cubic-bezier(.62,0,.18,1)', fill: 'both' }),
      mark.current.animate([{ transform: 'none' }, { transform: `translate(${dx}px, ${dy}px) scale(${scale})` }], { delay: 760, duration: 720, easing: 'cubic-bezier(.65,0,.15,1)', fill: 'both' }),
      mark.current.animate({ opacity: [1, 0] }, { delay: 1500, duration: 120, fill: 'both' }),
      word.current.animate({ opacity: [1, 0], transform: ['translateY(0)', 'translateY(10px)'] }, { delay: 660, duration: 260, easing: 'ease-in', fill: 'both' }),
    ]
    anims[0].onfinish = () => anims[0].cancel()
    return () => anims.forEach((a) => a.cancel())
  }, [])

  return (
    <>
      <div className="boot-bg" aria-hidden="true" />
      <div className="boot" aria-hidden="true">
        <div className="boot-stage">
          <div className="boot-mark" ref={mark}>
            <BrandLogo size={92} />
          </div>
          <p className="boot-word" ref={word}>
            {BRAND.name}
          </p>
        </div>
      </div>
    </>
  )
}
