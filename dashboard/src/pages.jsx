import { useEffect, useMemo, useRef, useState } from 'react'

import {
  OWNER,
  PAGES,
  QUOTE_LABEL,
  TODAY,
  TRADES,
  WEEK,
  WALK_LABEL,
  clientById,
  countPhrase,
  formatDay,
  formatFull,
  formatMonthDay,
  formatWeekday,
  greeting,
  inThisWeek,
  minutes,
  money,
  quoteParts,
  quoteTotal,
} from './data'
import Icon from './icons'
import { useDash } from './store'

function statusClass(status) {
  const key = String(status).toLowerCase().replace(/\s+/g, '')
  if (key === 'onsite') return 'onsite'
  if (key === 'enroute') return 'enroute'
  return key
}

function ApproveControl({ quote, align = 'end' }) {
  const { approveQuote, sentIds } = useDash()
  return (
    <div className="approve-wrap" style={{ alignItems: align === 'start' ? 'flex-start' : undefined }}>
      {quote.status === 'pending' ? (
        <button type="button" className="approve" data-testid="approve-send" onClick={() => approveQuote(quote.id)}>
          Approve & Send
        </button>
      ) : (
        <span className={`status ${quote.status}`} data-testid="quote-status">
          {QUOTE_LABEL[quote.status]}
        </span>
      )}
      {sentIds.includes(quote.id) ? (
        <p className="confirm" role="status">
          Quote & booking link texted to customer
        </p>
      ) : null}
    </div>
  )
}

function Breakdown({ quote }) {
  return (
    <table className="lines">
      <tbody>
        {quote.parts.map((part) => (
          <tr key={part.name}>
            <td>{part.name}</td>
            <td className="amt">{money(part.amount)}</td>
          </tr>
        ))}
        <tr>
          <td>Labor</td>
          <td className="amt">{money(quote.labor)}</td>
        </tr>
        <tr className="total">
          <td>Total</td>
          <td className="amt">{money(quoteTotal(quote))}</td>
        </tr>
      </tbody>
    </table>
  )
}

export function Overview() {
  const { quotes, walkthroughs, bookings, sentIds, go } = useDash()
  const pending = quotes.filter((quote) => quote.status === 'pending')
  const sent = quotes.filter((quote) => sentIds.includes(quote.id))
  const waiting = [...sent, ...pending.filter((quote) => !sentIds.includes(quote.id))].slice(0, 4)
  const todayJobs = bookings.filter((job) => job.date === TODAY).sort((a, b) => minutes(a.time) - minutes(b.time))
  const videos = [...walkthroughs]
    .filter((item) => item.kind === 'video')
    .sort((a, b) => b.date.localeCompare(a.date) || minutes(b.time) - minutes(a.time))
    .slice(0, 4)
  const quoted = quotes.reduce((sum, quote) => sum + quoteTotal(quote), 0)
  const bookedWeek = bookings.filter((job) => inThisWeek(job.date)).length
  const walksToday = walkthroughs.filter((item) => item.date === TODAY).length

  return (
    <>
      <p className="kicker">{formatFull(TODAY)}</p>
      <h1 className="hello" data-testid="greeting">
        {greeting()}, {OWNER}
      </h1>
      <section className="kpis" aria-label="Summary">
        <article className="kpi">
          <span>Today&apos;s Walkthroughs</span>
          <strong data-testid="kpi-walks">{walksToday}</strong>
        </article>
        <article className="kpi">
          <span>Pending Approvals</span>
          <strong data-testid="kpi-pending">{pending.length}</strong>
        </article>
        <article className="kpi">
          <span>Booked This Week</span>
          <strong data-testid="kpi-booked">{bookedWeek}</strong>
        </article>
        <article className="kpi">
          <span>Quoted Value</span>
          <strong data-testid="kpi-quoted">{money(quoted)}</strong>
        </article>
      </section>
      <div className="split">
        <section className="card" aria-labelledby="waiting-title">
          <div className="card-head">
            <h2 id="waiting-title">Quotes Waiting for Approval</h2>
            <button type="button" className="text-btn" onClick={() => go('quotes')}>
              View all
            </button>
          </div>
          {waiting.map((quote) => {
            const client = clientById(quote.clientId)
            return (
              <article key={quote.id} className="quote-row">
                <div className="who">
                  <strong>{client.name}</strong>
                  <p className="meta">
                    <span className="trade">{quote.trade}</span>
                    {' · '}
                    {quote.issue}
                  </p>
                  <p className="money">
                    <b>{money(quoteTotal(quote))}</b>
                    <span>
                      Parts {money(quoteParts(quote))} · Labor {money(quote.labor)}
                    </span>
                  </p>
                </div>
                <ApproveControl quote={quote} />
              </article>
            )
          })}
        </section>
        <section className="card" aria-labelledby="schedule-title">
          <div className="card-head">
            <h2 id="schedule-title">Today&apos;s Schedule</h2>
            <button type="button" className="text-btn" onClick={() => go('calendar', { date: TODAY })}>
              Calendar
            </button>
          </div>
          {todayJobs.map((job) => {
            const client = clientById(job.clientId)
            return (
              <button key={job.id} type="button" className="slot" onClick={() => go('calendar', { bookingId: job.id, date: job.date })}>
                <time>{job.time}</time>
                <span className="who">
                  <strong>{client.name}</strong>
                  <span className="meta">
                    {job.trade} · {job.service}
                  </span>
                </span>
                <span className={`status ${statusClass(job.status)}`}>{job.status}</span>
              </button>
            )
          })}
        </section>
      </div>
      <section className="card" aria-labelledby="walks-title">
        <div className="card-head">
          <h2 id="walks-title">Recent Video Walkthroughs</h2>
          <button type="button" className="text-btn" onClick={() => go('walkthroughs')}>
            Walkthroughs
          </button>
        </div>
        {videos.map((item) => {
          const client = clientById(item.clientId)
          return (
            <button key={item.id} type="button" className="walk-line" onClick={() => go('walkthroughs', { walkId: item.id })}>
              <span className="kind">Video</span>
              <span className="who">
                <strong>{client.name}</strong>
                <span className="meta">
                  {item.equipment} · {item.trade}
                </span>
              </span>
              <span className="when">
                {formatDay(item.date)} · {item.time}
              </span>
            </button>
          )
        })}
      </section>
    </>
  )
}

export function Walkthroughs() {
  const { walkthroughs, walkId, go } = useDash()
  const [openId, setOpenId] = useState(walkId)
  useEffect(() => {
    if (walkId) setOpenId(walkId)
  }, [walkId])
  const rows = [...walkthroughs].sort((a, b) => b.date.localeCompare(a.date) || minutes(b.time) - minutes(a.time))

  return (
    <>
      <header className="page-head">
        <div>
          <p className="kicker">Intake calls and live video</p>
          <h1>Walkthroughs</h1>
        </div>
      </header>
      <div className="card">
        {rows.map((item) => {
          const client = clientById(item.clientId)
          const open = openId === item.id
          return (
            <article key={item.id} className="walk-block" id={`walk-${item.id}`}>
              <button type="button" className="walk-line" aria-expanded={open} onClick={() => setOpenId(open ? null : item.id)}>
                <span className="kind">{item.kind === 'video' ? 'Video' : 'Call'}</span>
                <span className="who">
                  <strong>{client.name}</strong>
                  <span className="meta">
                    {item.trade} · {item.equipment}
                  </span>
                </span>
                <span className={`status ${item.status}`}>{WALK_LABEL[item.status]}</span>
              </button>
              {open ? (
                <div className="detail">
                  <p className="diagnosis">{item.diagnosis}</p>
                  <p className="meta">
                    {item.duration} · {formatDay(item.date)} · {item.time}
                  </p>
                  <button type="button" className="linkish" onClick={() => go('quotes', { quoteId: item.quoteId })}>
                    View quote
                  </button>
                </div>
              ) : null}
            </article>
          )
        })}
      </div>
    </>
  )
}

export function Quotes() {
  const { quotes, quoteFocus, sentIds } = useDash()
  const [filter, setFilter] = useState('pending')
  useEffect(() => {
    if (!quoteFocus) return
    const quote = quotes.find((item) => item.id === quoteFocus)
    if (quote) setFilter(quote.status)
    // Only follow a newly opened quote. Approving one should stay on the current filter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quoteFocus])

  const visible = quotes.filter((quote) => quote.status === filter || (filter === 'pending' && sentIds.includes(quote.id)))

  return (
    <>
      <header className="page-head">
        <div>
          <p className="kicker">Parts, labor, and your approval</p>
          <h1>Quotes</h1>
        </div>
      </header>
      <div className="filters" role="tablist" aria-label="Quote status">
        {[
          ['pending', 'Pending Approval'],
          ['approved', 'Approved & Sent'],
          ['booked', 'Booked'],
        ].map(([id, label]) => (
          <button key={id} type="button" className={filter === id ? 'chip on' : 'chip'} aria-pressed={filter === id} onClick={() => setFilter(id)}>
            {label}
          </button>
        ))}
      </div>
      <div className="stack">
        {visible.length === 0 ? <p className="empty">No quotes in this view.</p> : null}
        {visible.map((quote) => {
          const client = clientById(quote.clientId)
          return (
            <article key={quote.id} id={`quote-${quote.id}`} className={quoteFocus === quote.id ? 'quote-card focus' : 'quote-card'}>
              <header>
                <div className="who">
                  <strong>{client.name}</strong>
                  <p className="meta">
                    {quote.trade} · {quote.issue}
                  </p>
                  <p className="meta">{client.address}</p>
                </div>
                <span className={`status ${quote.status}`}>{QUOTE_LABEL[quote.status]}</span>
              </header>
              <Breakdown quote={quote} />
              {quote.status === 'pending' || sentIds.includes(quote.id) ? <ApproveControl quote={quote} align="start" /> : null}
            </article>
          )
        })}
      </div>
    </>
  )
}

export function Clients() {
  const { clients, quotes, bookings, clientId, setClientId, go } = useDash()
  const [query, setQuery] = useState('')
  const [trade, setTrade] = useState('All')
  const needle = query.trim().toLowerCase()
  const rows = clients.filter((client) => {
    if (trade !== 'All' && client.trade !== trade) return false
    if (!needle) return true
    const blob = [client.name, client.phone, client.address, client.trade, ...client.equipment].join(' ').toLowerCase()
    return blob.includes(needle)
  })
  const selected = clients.find((client) => client.id === clientId) ?? null

  return (
    <>
      <header className="page-head">
        <div>
          <p className="kicker">{countPhrase(rows.length, 'homeowner')}</p>
          <h1>Clients</h1>
        </div>
      </header>
      <input className="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search name, phone, address, equipment" aria-label="Search clients" />
      <div className="filters" aria-label="Trade">
        {['All', ...TRADES].map((item) => (
          <button key={item} type="button" className={trade === item ? 'chip on' : 'chip'} aria-pressed={trade === item} onClick={() => setTrade(item)}>
            {item}
          </button>
        ))}
      </div>
      <div className="directory">
        <div className="dir-head">
          <span>Homeowner</span>
          <span>Phone</span>
          <span>Property</span>
          <span>Equipment</span>
          <span>Work</span>
        </div>
        {rows.map((client) => {
          const quoteCount = quotes.filter((quote) => quote.clientId === client.id).length
          const jobCount = bookings.filter((job) => job.clientId === client.id).length
          return (
            <button key={client.id} type="button" className="client-row" onClick={() => setClientId(client.id)}>
              <span className="client-main">
                <strong>{client.name}</strong>
                <span className="meta">{client.trade}</span>
              </span>
              <span>{client.phone}</span>
              <span>{client.address}</span>
              <span>{client.equipment.join(', ')}</span>
              <span>
                {countPhrase(quoteCount, 'quote')} · {countPhrase(jobCount, 'job')}
              </span>
            </button>
          )
        })}
        {rows.length === 0 ? <p className="empty">No homeowners match that search.</p> : null}
      </div>
      {selected ? (
        <>
          <button type="button" className="drawer-scrim" aria-label="Close client" onClick={() => setClientId(null)} />
          <aside className="drawer" role="dialog" aria-modal="true" aria-label={selected.name}>
            <header>
              <div>
                <p className="kicker">{selected.trade}</p>
                <h2>{selected.name}</h2>
              </div>
              <button type="button" className="icon-btn" aria-label="Close" onClick={() => setClientId(null)}>
                <Icon name="close" />
              </button>
            </header>
            <dl>
              <div>
                <dt>Phone</dt>
                <dd>{selected.phone}</dd>
              </div>
              <div>
                <dt>Property</dt>
                <dd>{selected.address}</dd>
              </div>
              <div>
                <dt>Equipment on file</dt>
                <dd>{selected.equipment.join(', ')}</dd>
              </div>
            </dl>
            <div className="linked">
              <h3>Quotes</h3>
              {quotes
                .filter((quote) => quote.clientId === selected.id)
                .map((quote) => (
                  <button key={quote.id} type="button" onClick={() => go('quotes', { quoteId: quote.id })}>
                    {quote.issue}
                    <span className="meta">
                      {' '}
                      · {money(quoteTotal(quote))} · {QUOTE_LABEL[quote.status]}
                    </span>
                  </button>
                ))}
            </div>
            <div className="linked">
              <h3>Jobs</h3>
              {bookings.filter((job) => job.clientId === selected.id).length === 0 ? <p className="meta">No jobs on the calendar yet.</p> : null}
              {bookings
                .filter((job) => job.clientId === selected.id)
                .map((job) => (
                  <button key={job.id} type="button" onClick={() => go('calendar', { bookingId: job.id, date: job.date })}>
                    {formatDay(job.date)} · {job.time} · {job.service}
                  </button>
                ))}
            </div>
          </aside>
        </>
      ) : null}
    </>
  )
}

export function Messages() {
  const { threads, sendReply, threadId } = useDash()
  const [activeId, setActiveId] = useState(threadId || 'owen')
  const [showThread, setShowThread] = useState(false)
  const [draft, setDraft] = useState('')
  const scroller = useRef(null)
  useEffect(() => {
    if (threadId) setActiveId(threadId)
  }, [threadId])
  const active = threads.find((thread) => thread.clientId === activeId) ?? threads[0]
  const client = clientById(active.clientId)

  useEffect(() => {
    if (scroller.current) scroller.current.scrollTop = scroller.current.scrollHeight
  }, [active.clientId, active.messages.length])

  return (
    <>
      <header className="page-head">
        <div>
          <p className="kicker">Texts from Jet</p>
          <h1>Messages</h1>
        </div>
      </header>
      <div className={showThread ? 'inbox show-thread' : 'inbox'}>
        <div className="list">
          {threads.map((thread) => {
            const person = clientById(thread.clientId)
            const last = thread.messages[thread.messages.length - 1]
            return (
              <button
                key={thread.clientId}
                type="button"
                className={thread.clientId === active.clientId ? 'thread-btn on' : 'thread-btn'}
                onClick={() => {
                  setActiveId(thread.clientId)
                  setShowThread(true)
                }}
              >
                <span className="thread-top">
                  <strong>{person.name}</strong>
                  <span className="when">{last.time}</span>
                </span>
                <span className="meta">{person.trade}</span>
                <span className="preview">{last.text}</span>
              </button>
            )
          })}
        </div>
        <section className="thread" aria-label={`Texts with ${client.name}`}>
          <header className="thread-head">
            <div>
              <button type="button" className="text-btn back-link" onClick={() => setShowThread(false)}>
                All messages
              </button>
              <h2>{client.name}</h2>
              <p className="meta">
                {client.phone} · {client.trade}
              </p>
            </div>
          </header>
          <div className="bubbles" ref={scroller}>
            {active.messages.map((message) => (
              <article key={message.id} className={message.from === 'jet' || message.from === 'owner' ? 'bubble jet' : 'bubble'}>
                <small>{message.from === 'them' ? client.name.split(' ')[0] : message.from === 'owner' ? 'You' : 'Jet'}</small>
                {message.text}
              </article>
            ))}
          </div>
          <form
            className="composer"
            onSubmit={(event) => {
              event.preventDefault()
              sendReply(active.clientId, draft)
              setDraft('')
            }}
          >
            <input
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              aria-label={`Reply to ${client.name}`}
              placeholder={`Text ${client.name.split(' ')[0]}`}
            />
            <button type="submit">Send</button>
          </form>
        </section>
      </div>
    </>
  )
}

export function Calendar() {
  const { bookings, bookingId, setBookingId, calDay, go } = useDash()
  const [mode, setMode] = useState('week')
  const [day, setDay] = useState(calDay || TODAY)
  useEffect(() => {
    if (calDay) setDay(calDay)
  }, [calDay])
  const days = mode === 'day' ? [day] : WEEK
  const index = Math.max(0, WEEK.indexOf(day))
  const selected = bookings.find((job) => job.id === bookingId) ?? null
  const selectedClient = selected ? clientById(selected.clientId) : null

  return (
    <>
      <header className="page-head">
        <div>
          <p className="kicker">Booked jobs</p>
          <h1>Calendar</h1>
        </div>
      </header>
      <div className="cal-head">
        <div className="seg" role="group" aria-label="Calendar range">
          <button type="button" className={mode === 'week' ? 'on' : ''} aria-pressed={mode === 'week'} onClick={() => setMode('week')}>
            Week
          </button>
          <button type="button" className={mode === 'day' ? 'on' : ''} aria-pressed={mode === 'day'} onClick={() => setMode('day')}>
            Day
          </button>
        </div>
        {mode === 'day' ? (
          <div className="day-nav">
            <button type="button" className="icon-btn" aria-label="Previous day" disabled={index === 0} onClick={() => setDay(WEEK[index - 1])}>
              ‹
            </button>
            <strong>{formatFull(day)}</strong>
            <button type="button" className="icon-btn" aria-label="Next day" disabled={index === WEEK.length - 1} onClick={() => setDay(WEEK[index + 1])}>
              ›
            </button>
          </div>
        ) : (
          <p className="meta">
            {formatMonthDay(WEEK[0])} – {formatMonthDay(WEEK[6])}
          </p>
        )}
      </div>
      <div className={mode === 'day' ? 'week single' : 'week'}>
        {days.map((date) => {
          const jobs = bookings.filter((job) => job.date === date).sort((a, b) => minutes(a.time) - minutes(b.time))
          return (
            <section key={date} className={date === TODAY ? 'day-col today' : 'day-col'} aria-label={formatFull(date)}>
              <header>
                <span>{formatWeekday(date)}</span>
                <b>{formatMonthDay(date)}</b>
              </header>
              {jobs.length === 0 ? <p className="empty">Open</p> : null}
              {jobs.map((job) => {
                const client = clientById(job.clientId)
                return (
                  <button key={job.id} type="button" className={bookingId === job.id ? 'job on' : 'job'} onClick={() => setBookingId(job.id)}>
                    <strong>
                      {job.time} · {client.name}
                    </strong>
                    <span>
                      {job.trade} · {job.service}
                    </span>
                    <span className={`status ${statusClass(job.status)}`}>{job.status}</span>
                  </button>
                )
              })}
            </section>
          )
        })}
      </div>
      {selected && selectedClient ? (
        <>
          <button type="button" className="drawer-scrim" aria-label="Close job" onClick={() => setBookingId(null)} />
          <aside className="drawer" role="dialog" aria-modal="true" aria-label={selected.service}>
            <header>
              <div>
                <p className="kicker">{selected.trade}</p>
                <h2>{selected.service}</h2>
              </div>
              <button type="button" className="icon-btn" aria-label="Close" onClick={() => setBookingId(null)}>
                <Icon name="close" />
              </button>
            </header>
            <span className={`status ${statusClass(selected.status)}`}>{selected.status}</span>
            <dl>
              <div>
                <dt>Homeowner</dt>
                <dd>{selectedClient.name}</dd>
              </div>
              <div>
                <dt>When</dt>
                <dd>
                  {formatFull(selected.date)} · {selected.time}–{selected.end}
                </dd>
              </div>
              <div>
                <dt>Property</dt>
                <dd>{selectedClient.address}</dd>
              </div>
              <div>
                <dt>Equipment</dt>
                <dd>{selectedClient.equipment.join(', ')}</dd>
              </div>
            </dl>
            <div className="linked">
              <button type="button" onClick={() => go('clients', { clientId: selectedClient.id })}>
                View client
              </button>
              {selected.quoteId ? (
                <button type="button" onClick={() => go('quotes', { quoteId: selected.quoteId })}>
                  View quote
                </button>
              ) : null}
            </div>
          </aside>
        </>
      ) : null}
    </>
  )
}

export function Settings() {
  const { theme, switchTheme } = useDash()
  return (
    <>
      <header className="page-head">
        <div>
          <p className="kicker">Workspace</p>
          <h1>Settings</h1>
        </div>
      </header>
      <div className="settings-grid">
        <article>
          <h2>Owner</h2>
          <p>
            <strong>{OWNER}</strong>
          </p>
          <p className="meta">Jet business owner desk for residential trade work.</p>
        </article>
        <article>
          <h2>Appearance</h2>
          <p className="meta">{theme === 'dark' ? 'Dark' : 'Light'} mode is on.</p>
          <div className="theme-row">
            <button type="button" className={theme === 'dark' ? 'chip on' : 'chip'} onClick={(event) => theme !== 'dark' && switchTheme({ x: event.clientX, y: event.clientY })}>
              Dark
            </button>
            <button type="button" className={theme === 'light' ? 'chip on' : 'chip'} onClick={(event) => theme !== 'light' && switchTheme({ x: event.clientX, y: event.clientY })}>
              Light
            </button>
          </div>
        </article>
        <article>
          <h2>Trades</h2>
          <p className="meta">{TRADES.join(' · ')}</p>
        </article>
        <article>
          <h2>Shortcuts</h2>
          <div className="shortcuts">
            <div>
              <span>Command palette</span>
              <span>⌘K</span>
            </div>
            <div>
              <span>Open a tab</span>
              <span>1–6</span>
            </div>
            <div>
              <span>Light / dark</span>
              <span>T</span>
            </div>
            <div>
              <span>Close</span>
              <span>Esc</span>
            </div>
          </div>
        </article>
      </div>
    </>
  )
}

export function CommandPalette() {
  const dash = useDash()
  const { paletteOpen, closePalette, go, quotes, walkthroughs, bookings } = dash
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const inputRef = useRef(null)

  const items = useMemo(() => {
    const pages = PAGES.map((page) => ({
      group: 'Page',
      title: page.label,
      hint: page.hint,
      run: () => go(page.id),
    }))
    const trade = [
      ...dash.clients.map((client) => ({
        group: 'Homeowner',
        title: client.name,
        hint: `${client.trade} · ${client.equipment[0]}`,
        run: () => go('clients', { clientId: client.id }),
      })),
      ...quotes.map((quote) => ({
        group: 'Quote',
        title: quote.issue,
        hint: `${clientById(quote.clientId).name} · ${QUOTE_LABEL[quote.status]}`,
        run: () => go('quotes', { quoteId: quote.id }),
      })),
      ...walkthroughs.map((item) => ({
        group: 'Walkthrough',
        title: item.equipment,
        hint: `${clientById(item.clientId).name} · ${item.trade}`,
        run: () => go('walkthroughs', { walkId: item.id }),
      })),
      ...bookings.map((job) => ({
        group: 'Job',
        title: job.service,
        hint: `${clientById(job.clientId).name} · ${formatDay(job.date)} ${job.time}`,
        run: () => go('calendar', { bookingId: job.id, date: job.date }),
      })),
    ]
    const needle = query.trim().toLowerCase()
    const pool = needle
      ? [...pages, ...trade].filter((item) => `${item.group} ${item.title} ${item.hint}`.toLowerCase().includes(needle))
      : pages
    return pool.slice(0, 12)
  }, [bookings, dash.clients, go, query, quotes, walkthroughs])

  useEffect(() => {
    if (!paletteOpen) return undefined
    setQuery('')
    setActive(0)
    const timer = window.setTimeout(() => inputRef.current?.focus(), 20)
    return () => window.clearTimeout(timer)
  }, [paletteOpen])

  useEffect(() => {
    if (!paletteOpen) return undefined
    const onKey = (event) => {
      if (event.key === 'ArrowDown') {
        event.preventDefault()
        setActive((index) => Math.min(index + 1, Math.max(0, items.length - 1)))
      } else if (event.key === 'ArrowUp') {
        event.preventDefault()
        setActive((index) => Math.max(index - 1, 0))
      } else if (event.key === 'Enter' && items[active]) {
        event.preventDefault()
        items[Math.min(active, items.length - 1)].run()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [active, items, paletteOpen])

  if (!paletteOpen) return null
  const current = Math.min(active, Math.max(0, items.length - 1))

  return (
    <div className="palette-wrap" onPointerDown={(event) => event.target === event.currentTarget && closePalette()}>
      <div className="palette" role="dialog" aria-modal="true" aria-label="Command palette">
        <label className="palette-search">
          <Icon name="search" size={18} />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setActive(0)
            }}
            placeholder="Search the 6 pages and trade work"
            aria-label="Search the 6 pages and trade work"
          />
          <kbd>esc</kbd>
        </label>
        <div className="palette-list">
          {items.length === 0 ? <p className="empty">Nothing matches.</p> : null}
          {items.map((item, index) => (
            <button key={`${item.group}-${item.title}-${index}`} type="button" className={index === current ? 'hit on' : 'hit'} onMouseEnter={() => setActive(index)} onClick={item.run}>
              <em>{item.group}</em>
              <span>
                <b>{item.title}</b>
                <small>{item.hint}</small>
              </span>
            </button>
          ))}
        </div>
        <footer className="palette-foot">
          <span>Pages, homeowners, quotes, walkthroughs, jobs</span>
          <span>↑↓ · enter</span>
        </footer>
      </div>
    </div>
  )
}
