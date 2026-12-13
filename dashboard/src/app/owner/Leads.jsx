import { useEffect, useRef, useState } from 'react'
import { PageHead } from '../../components/ui'
import { useCrm } from '../store'

const FROM = { jet: 'Jet', owner: 'Jayver' }

export default function Leads() {
  const { leads, threads, replyToLead } = useCrm()
  const [active, setActive] = useState(leads[0]?.id ?? '')
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState('')
  const log = useRef(null)
  const lead = leads.find((item) => item.id === active) ?? leads[0]
  const messages = threads[lead?.id] ?? []

  useEffect(() => {
    const node = log.current
    if (node) node.scrollTop = node.scrollHeight
  }, [messages.length, active])

  const send = (event) => {
    event.preventDefault()
    if (!draft.trim() || !lead) return
    replyToLead(lead.id, draft)
    setDraft('')
  }

  return (
    <div className="owner-page">
      <PageHead title="Leads & Messages" sub="Homeowner texts — intake links, approved quotes, and booking confirmations." />
      <div className={`owner-split ${open ? 'open' : ''}`}>
        <section className="card owner-list" aria-label="Homeowners">
          <ul>
            {leads.map((item) => {
              const last = threads[item.id]?.at(-1)
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    className={item.id === lead?.id ? 'on' : ''}
                    onClick={() => {
                      setActive(item.id)
                      setOpen(true)
                    }}
                  >
                    <strong>{item.name}</strong>
                    <em>
                      {item.trade} · {item.issue}
                    </em>
                    <p>{last?.text}</p>
                  </button>
                </li>
              )
            })}
          </ul>
        </section>

        <section className="card owner-thread" aria-label={lead ? `Texts with ${lead.name}` : 'Texts'}>
          {lead ? (
            <>
              <header className="owner-thread-head">
                <button type="button" className="owner-back" onClick={() => setOpen(false)}>
                  All homeowners
                </button>
                <div>
                  <strong>{lead.name}</strong>
                  <p>
                    {lead.trade} · {lead.issue} · {lead.phone}
                  </p>
                </div>
              </header>
              <div className="owner-log" ref={log}>
                {messages.map((message) => (
                  <article key={message.id} className={`owner-bubble ${message.from}`}>
                    <header>
                      <span>{message.from === 'them' ? lead.name.split(' ')[0] : FROM[message.from]}</span>
                      <time>{message.time}</time>
                    </header>
                    <p>{message.text}</p>
                  </article>
                ))}
              </div>
              <form className="owner-reply" onSubmit={send}>
                <label className="sr-only" htmlFor="owner-reply">
                  Reply to {lead.name}
                </label>
                <input
                  id="owner-reply"
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  placeholder="Text the homeowner…"
                  autoComplete="off"
                />
                <button className="btn solid" type="submit" disabled={!draft.trim()}>
                  Send
                </button>
              </form>
            </>
          ) : null}
        </section>
      </div>
    </div>
  )
}
