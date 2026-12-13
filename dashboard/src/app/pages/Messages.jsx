import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import Icon from '../../components/Icon'
import { Empty, PageHead, Segmented } from '../../components/ui'
import { useApp } from '../../lib/store'
import { clock, initials, uid } from '../../lib/format'
import { money } from '../../lib/numbers'
import { prefersReduced } from '../../lib/motion'
import { isOpen, stageOf } from '../crm'
import { useCrm } from '../store'
import { Face, Flag } from '../Marks'
import { CHATS, CONTACTS, REPLIES } from './messagesData'

/* ------------------------------------------------------------------
   Messages — ported from v22: inbox list with search and unread
   counts, a live thread with sending, typing indicator and auto-replies.
   Jet adds deal context: every client chat is tied to its open deal
   on the pipeline, with quick CRM actions in the side panel.
   ------------------------------------------------------------------ */

const nowLabel = () => clock(new Date()).replace(/^0/, '')
const pick = (list) => list[Math.floor(Math.random() * list.length)]
const seed = () => CHATS.map((c) => ({ ...c, messages: c.messages.map((m, i) => ({ ...m, id: `${c.id}-${i}` })) }))

/** Client photo with an initials fallback; teammates use the shared Face. */
function Avatar({ who, size = 44 }) {
  const [broken, setBroken] = useState(false)
  if (who.face) return <Face id={who.face} size={size} />
  return (
    <span className="photo" style={{ width: size, height: size, '--hue': who.hue, fontSize: size * 0.36 }} title={who.name}>
      {who.photo && !broken ? <img src={who.photo} alt="" loading="lazy" draggable="false" onError={() => setBroken(true)} /> : initials(who.name)}
    </span>
  )
}

/** Day label shown next to a conversation: the time for today, the day otherwise. */
const stamp = (m) => (m.day === 'Today' ? m.time : m.day)

/** “closes in 5 days” from a deal's expected-close day offset. */
const closeNote = (d) => {
  if (d.stage === 'won') return 'won'
  if (d.stage === 'lost') return 'closed lost'
  if (d.expected > 1) return `closes in ${d.expected} days`
  if (d.expected === 1) return 'closes tomorrow'
  if (d.expected === 0) return 'closes today'
  return `${-d.expected} days past close date`
}

export default function Messages() {
  const { toast } = useApp()
  const { go, deals, members, log, openFx, addTask } = useCrm()
  const [chats, setChats] = useState(seed)
  const [active, setActive] = useState(CHATS[0].id)
  const [filter, setFilter] = useState('all')
  const [query, setQuery] = useState('')
  const [draft, setDraft] = useState('')
  const [typing, setTyping] = useState({})
  const [info, setInfo] = useState(false)
  const [now, setNow] = useState(null)
  const scroller = useRef(null)
  const timers = useRef([])
  const activeNow = useRef(active)
  const messaged = useRef(new Set())

  const chat = chats.find((c) => c.id === active) ?? chats[0]
  const who = CONTACTS[chat.id]
  const online = (p) => (p.kind === 'team' ? Boolean(members.find((m) => m.id === p.id)?.online) : p.online)
  const isOnline = online(who)
  const hereTyping = Boolean(typing[chat.id])

  /* the deal each client conversation is about — read live from the pipeline */
  const dealOf = useMemo(() => {
    const map = {}
    Object.values(CONTACTS).forEach((p) => {
      if (p.kind !== 'client') return
      const open = deals.filter((d) => d.company === p.company && isOpen(d)).sort((a, b) => b.value - a.value)
      map[p.id] = open.find((d) => d.title === p.deal) ?? open[0] ?? deals.filter((d) => d.company === p.company).sort((a, b) => (b.closed ?? -999) - (a.closed ?? -999))[0] ?? null
    })
    return map
  }, [deals])
  const deal = dealOf[who.id]
  const teamDeals = useMemo(
    () => (who.kind === 'team' ? deals.filter((d) => d.owner === who.id && isOpen(d)).sort((a, b) => b.value - a.value).slice(0, 3) : []),
    [deals, who],
  )

  const unreadTotal = chats.reduce((s, c) => s + c.unread, 0)
  const count = (kind) => chats.filter((c) => CONTACTS[c.id].kind === kind).length
  const shown = chats.filter((c) => {
    const p = CONTACTS[c.id]
    const t = query.trim().toLowerCase()
    if (filter === 'unread' ? !c.unread : filter !== 'all' && p.kind !== filter) return false
    return !t || `${p.name} ${p.company} ${p.role}`.toLowerCase().includes(t)
  })
  const files = chat.messages.filter((m) => m.file)

  /* contact's local time ticks along */
  useEffect(() => {
    const tick = () => setNow(new Date())
    const first = window.setTimeout(tick, 0)
    const t = window.setInterval(tick, 30000)
    return () => {
      window.clearTimeout(first)
      window.clearInterval(t)
    }
  }, [])
  useEffect(() => {
    activeNow.current = active
  }, [active])
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), [])

  /* the open thread counts as read once you've had a moment to see it */
  const openUnread = chat.unread
  useEffect(() => {
    if (!openUnread) return undefined
    const t = window.setTimeout(() => setChats((list) => list.map((c) => (c.id === active ? { ...c, unread: 0 } : c))), 1600)
    return () => window.clearTimeout(t)
  }, [active, openUnread])

  /* opening a thread jumps to its newest message; new bubbles glide into view */
  useLayoutEffect(() => {
    const el = scroller.current
    if (el) el.scrollTop = el.scrollHeight
  }, [active])
  useEffect(() => {
    const el = scroller.current
    el?.scrollTo({ top: el.scrollHeight, behavior: prefersReduced() ? 'auto' : 'smooth' })
  }, [chat.messages.length, hereTyping])

  const push = (id, msg, away = false) =>
    setChats((list) => list.map((c) => (c.id === id ? { ...c, messages: [...c.messages, { id: uid(), day: 'Today', ...msg }], unread: c.unread + (away ? 1 : 0) } : c)))

  const open = (id) => {
    setActive(id)
    setChats((list) => list.map((c) => (c.id === id ? { ...c, unread: 0 } : c)))
  }

  const markAllRead = () => {
    setChats((list) => list.map((c) => ({ ...c, unread: 0 })))
    toast('All caught up', `${unreadTotal} message${unreadTotal === 1 ? '' : 's'} marked as read.`, { icon: 'check' })
  }

  const send = (e) => {
    e.preventDefault()
    const text = draft.trim()
    if (!text) return
    const id = chat.id
    const p = who
    push(id, { from: 'me', text, time: nowLabel(), fresh: true })
    setDraft('')
    if (!prefersReduced()) {
      e.currentTarget.querySelector('.msg-send svg')?.animate(
        [
          { transform: 'none', opacity: 1 },
          { transform: 'translate(20px, -20px) rotate(8deg) scale(0.8)', opacity: 0, offset: 0.45 },
          { transform: 'translate(-18px, 18px) scale(0.8)', opacity: 0, offset: 0.46 },
          { transform: 'none', opacity: 1 },
        ],
        { duration: 680, easing: 'cubic-bezier(.3,.7,.2,1)' },
      )
    }
    // the first message to someone this session lands on the dashboard's Team Activity feed
    if (!messaged.current.has(id)) {
      messaged.current.add(id)
      log({ icon: 'chat', tone: 'blue', text: p.kind === 'client' ? `messaged ${p.name} at ${p.company}` : `messaged ${p.name}` })
    }
    timers.current.push(
      window.setTimeout(() => setTyping((t) => ({ ...t, [id]: true })), 700),
      window.setTimeout(
        () => {
          setTyping((t) => {
            const next = { ...t }
            delete next[id]
            return next
          })
          const reply = pick(REPLIES[p.kind])
          const away = activeNow.current !== id
          push(id, { from: 'them', text: reply, time: nowLabel(), fresh: true }, away)
          if (away) toast(p.name, reply, { icon: 'chat' })
        },
        2100 + Math.random() * 900,
      ),
    )
  }

  const call = (video = false) => go('calls', { call: who.id, video })
  const followUp = () =>
    addTask({
      type: who.kind === 'client' ? 'call' : 'todo',
      title: who.kind === 'client' ? `Follow up with ${who.name.split(' ')[0]}` : `Sync with ${who.name.split(' ')[0]}`,
      company: who.kind === 'client' ? who.company : 'Internal',
      due: 1,
      priority: 'medium',
      owner: 'me',
    })

  const localTime = now && who.zone ? new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: who.zone }).format(now) : null

  /* thread with a date chip wherever the day changes */
  const thread = []
  chat.messages.forEach((m, i) => {
    if (m.day !== chat.messages[i - 1]?.day) {
      thread.push(
        <span key={`day-${m.day}-${i}`} className="msg-day">
          {m.day}
        </span>,
      )
    }
    thread.push(
      <div key={m.id} className={`msg-bubble ${m.from} ${m.fresh ? 'fresh' : ''}`} style={{ '--i': Math.max(0, i - (chat.messages.length - 8)) }}>
        {m.file ? (
          <button type="button" className="msg-file" onClick={() => toast('Opening file', m.file.name, { icon: 'doc' })}>
            <i>
              <Icon name="doc" size={18} />
            </i>
            <span>
              <b>{m.file.name}</b>
              <small>{m.file.size} · PDF</small>
            </span>
          </button>
        ) : null}
        {m.text ? <p>{m.text}</p> : null}
        <small className="msg-time">
          {m.time}
          {m.from === 'me' ? <Icon name="check" size={13} stroke={2.2} /> : null}
        </small>
      </div>,
    )
  })

  return (
    <div className="msg-page">
      <PageHead title="Messages" sub={unreadTotal ? `${unreadTotal} unread · deal chats with clients and your team` : 'All caught up · deal chats with clients and your team'}>
        <Segmented
          label="Filter conversations"
          value={filter}
          onChange={setFilter}
          items={[
            { key: 'all', label: 'All', count: chats.length },
            { key: 'client', label: 'Clients', count: count('client') },
            { key: 'team', label: 'Team', count: count('team') },
            { key: 'unread', label: 'Unread', count: chats.filter((c) => c.unread).length },
          ]}
        />
        <button type="button" className="btn lg msg-readall" onClick={markAllRead} disabled={!unreadTotal}>
          <Icon name="check" size={18} />
          Mark all read
        </button>
      </PageHead>

      <section className={`card fx-card msg-shell ${info ? 'info-open' : ''}`} style={{ '--d': '80ms' }}>
        {/* ---------------- conversation list ---------------- */}
        <aside className="msg-list">
          <label className="msg-search rv" style={{ '--i': 0 }}>
            <Icon name="search" size={18} />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search people or companies" aria-label="Search conversations" />
            {query ? (
              <button type="button" onClick={() => setQuery('')} aria-label="Clear search">
                <Icon name="close" size={15} stroke={2} />
              </button>
            ) : null}
          </label>
          <ul className="msg-items" key={filter}>
            {shown.map((c, i) => {
              const p = CONTACTS[c.id]
              const last = c.messages[c.messages.length - 1]
              const isTyping = Boolean(typing[c.id])
              return (
                <li key={c.id} className="msg-row" style={{ '--r': i }}>
                  <button type="button" className={`msg-item ${c.id === chat.id ? 'on' : ''} ${c.unread ? 'unread' : ''}`} onClick={() => open(c.id)} aria-label={`${p.name}${c.unread ? `, ${c.unread} unread` : ''}`}>
                    <span className="msg-av">
                      <Avatar who={p} size={50} />
                      {online(p) ? <i className="msg-online" /> : null}
                      {c.unread ? <em className="msg-dot-count">{c.unread}</em> : null}
                    </span>
                    <span className="msg-item-text">
                      <span className="msg-item-top">
                        <b>{p.name}</b>
                        <small>{stamp(last)}</small>
                      </span>
                      <span className="msg-item-co">
                        {p.kind === 'team' ? <i className="msg-team-tag">Team</i> : null}
                        {p.kind === 'client' ? p.company : p.role}
                      </span>
                      <span className="msg-item-bottom">
                        <small className={isTyping ? 'typing' : ''}>{isTyping ? 'typing…' : `${last.from === 'me' ? 'You: ' : ''}${last.text || last.file?.name}`}</small>
                        {c.unread ? <em>{c.unread}</em> : null}
                      </span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
          {shown.length === 0 ? <Empty title="No conversations" body={query ? `Nothing matches “${query}”.` : 'You’re all caught up.'} /> : null}
        </aside>

        {/* ---------------- thread ---------------- */}
        <div className="msg-pane">
          <header className="msg-head rv" style={{ '--i': 1 }} key={`h${chat.id}`}>
            <span className="msg-av">
              <Avatar who={who} size={52} />
              {isOnline ? <i className="msg-online" /> : null}
            </span>
            <div className="msg-head-text">
              <b>{who.name}</b>
              <small>
                {hereTyping ? <span className="msg-typing-word">typing…</span> : isOnline ? 'Online now' : 'Last seen recently'} · {who.kind === 'client' ? `${who.role}, ${who.company}` : who.role}
              </small>
            </div>
            {deal ? (
              <span className={`fx-pill ${deal.stage === 'won' ? 'green' : 'orange'} msg-head-deal`}>
                {deal.title} · {money(deal.value)}
              </span>
            ) : null}
            <div className="msg-head-acts">
              <button type="button" className="fx-round soft" onClick={() => call(false)} aria-label={`Call ${who.name}`} title="Call">
                <Icon name="phone" size={20} />
              </button>
              <button type="button" className="fx-round soft" onClick={() => call(true)} aria-label={`Video call ${who.name}`} title="Video call">
                <Icon name="video" size={20} />
              </button>
              <button type="button" className={`fx-round soft msg-info-btn ${info ? 'on' : ''}`} onClick={() => setInfo((v) => !v)} aria-label="Contact details" aria-expanded={info} title="Details">
                <Icon name={info ? 'close' : 'user'} size={20} />
              </button>
            </div>
          </header>

          <div className="msg-scroll" ref={scroller} key={chat.id} aria-live="polite">
            {thread}
            {hereTyping ? (
              <div className="msg-bubble them msg-typing" aria-label={`${who.name} is typing`}>
                <i />
                <i />
                <i />
              </div>
            ) : null}
          </div>

          <form className="msg-compose" onSubmit={send}>
            <button type="button" className="fx-round sm msg-attach" onClick={() => toast('Attach a file', 'Pick a proposal or contract from Files.', { icon: 'paperclip' })} aria-label="Attach file">
              <Icon name="paperclip" size={18} />
            </button>
            <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={`Message ${who.name.split(' ')[0]}…`} aria-label="Message" />
            <button type="submit" className="msg-send" disabled={!draft.trim()} aria-label="Send">
              <Icon name="send" size={19} />
            </button>
          </form>
        </div>

        {/* ---------------- contact + deal panel ---------------- */}
        <aside className="msg-info" key={`i${chat.id}`} aria-label={`${who.name} details`}>
          <button type="button" className="fx-round soft sm msg-info-close" onClick={() => setInfo(false)} aria-label="Close details">
            <Icon name="close" size={15} stroke={2} />
          </button>
          <div className="msg-info-who">
            <span className="msg-av">
              <Avatar who={who} size={88} />
              {isOnline ? <i className="msg-online big" /> : null}
            </span>
            <b>{who.name}</b>
            <small>{who.kind === 'client' ? `${who.role} · ${who.company}` : who.role}</small>
            <span className="msg-info-meta">
              {who.kind === 'client' ? <Flag code={who.country} size={18} /> : <Icon name="users" size={15} />}
              {localTime ? `${localTime} local time` : who.company}
            </span>
          </div>

          <div className="msg-quick">
            {[
              { icon: 'phone', label: 'Call', run: () => call(false) },
              { icon: 'mail', label: 'Email', run: () => toast('Email draft opened', `To ${who.email}`, { icon: 'mail' }) },
              { icon: 'calendar', label: 'Meeting', run: () => openFx('meeting', { day: 1, slot: 's12' }) },
              { icon: 'checkSquare', label: 'Task', run: followUp },
            ].map((a) => (
              <button key={a.label} type="button" className="msg-quick-btn" onClick={a.run}>
                <span className="fx-round soft sm">
                  <Icon name={a.icon} size={17} />
                </span>
                {a.label}
              </button>
            ))}
          </div>

          {who.kind === 'client' ? (
            deal ? (
              <div className="msg-deal">
                <span className="msg-label">{isOpen(deal) ? 'Open deal' : 'Latest deal'}</span>
                <b>{deal.title}</b>
                <div className="msg-deal-row">
                  <strong>{money(deal.value)}</strong>
                  <span className={`fx-pill ${deal.stage === 'won' ? 'green' : deal.stage === 'lost' ? 'red' : 'orange'}`}>{stageOf(deal.stage).label}</span>
                </div>
                <span className="fx-track">
                  <i style={{ width: `${stageOf(deal.stage).prob}%` }} />
                </span>
                <small>
                  {stageOf(deal.stage).prob}% likely · {closeNote(deal)}
                </small>
                <button type="button" className="btn tiny solid" onClick={() => go('pipeline')}>
                  View in pipeline
                  <Icon name="arrowRight" size={14} />
                </button>
              </div>
            ) : (
              <div className="msg-deal">
                <span className="msg-label">No open deal</span>
                <button type="button" className="btn tiny solid" onClick={() => openFx('deal')}>
                  Create deal
                </button>
              </div>
            )
          ) : (
            <div className="msg-deal">
              <span className="msg-label">Their open deals</span>
              {teamDeals.length ? (
                teamDeals.map((d) => (
                  <span key={d.id} className="msg-team-deal">
                    <span>
                      <b>{d.company}</b>
                      <small>
                        {d.title} · {stageOf(d.stage).label}
                      </small>
                    </span>
                    <em>{money(d.value)}</em>
                  </span>
                ))
              ) : (
                <small>Nothing open right now.</small>
              )}
            </div>
          )}

          <div className="msg-shared">
            <span className="msg-label">Shared files</span>
            {files.length ? (
              files.map((m) => (
                <button key={m.id} type="button" className="msg-shared-file" onClick={() => toast('Opening file', m.file.name, { icon: 'doc' })}>
                  <i>
                    <Icon name="doc" size={16} />
                  </i>
                  <span>
                    <b>{m.file.name}</b>
                    <small>
                      {m.file.size} · {m.day}
                    </small>
                  </span>
                </button>
              ))
            ) : (
              <small>No files in this conversation yet.</small>
            )}
          </div>
        </aside>
      </section>
    </div>
  )
}
