import { useEffect, useState } from 'react'
import { PageHead } from '../../components/ui'
import { useCrm } from '../store'
import { QuoteCard } from './bits'

const TABS = [
  { id: 'pending', label: 'Pending Owner Approval' },
  { id: 'sent', label: 'Approved & Sent' },
  { id: 'booked', label: 'Booked' },
]

export default function Quotes() {
  const { quotes, params, approvedNow } = useCrm()
  const [tab, setTab] = useState('pending')

  useEffect(() => {
    if (!params.id) return undefined
    const quote = quotes.find((item) => item.id === params.id)
    if (quote) setTab(quote.status === 'pending' ? 'pending' : quote.status)
    const frame = window.requestAnimationFrame(() => {
      document.getElementById(`quote-${params.id}`)?.scrollIntoView({ block: 'nearest' })
    })
    return () => window.cancelAnimationFrame(frame)
    // Open the quote that a walkthrough linked to. Later status edits should not yank the tab.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.id])

  const counts = {
    pending: quotes.filter((quote) => quote.status === 'pending').length,
    sent: quotes.filter((quote) => quote.status === 'sent').length,
    booked: quotes.filter((quote) => quote.status === 'booked').length,
  }
  const visible = quotes.filter((quote) => (tab === 'pending' ? quote.status === 'pending' || approvedNow.has(quote.id) : quote.status === tab))

  return (
    <div className="owner-page">
      <PageHead title="Quotes" sub="Approve an estimate and Jet texts the homeowner a booking link." />
      <div className="owner-filters" role="tablist" aria-label="Quote status">
        {TABS.map((item) => (
          <button key={item.id} type="button" role="tab" aria-selected={tab === item.id} className={tab === item.id ? 'on' : ''} onClick={() => setTab(item.id)}>
            {item.label}
            <em>{counts[item.id]}</em>
          </button>
        ))}
      </div>
      <div className="owner-cards">
        {visible.map((quote) => (
          <QuoteCard key={quote.id} quote={quote} />
        ))}
        {!visible.length ? <p className="card owner-empty">No quotes in this list.</p> : null}
      </div>
    </div>
  )
}
