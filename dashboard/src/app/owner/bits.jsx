import { usd } from '../../lib/format'
import { initials } from '../../lib/format'
import { useCrm } from '../store'
import { STATUS_LABEL, quoteMoney } from '../ownerData'

export function Tag({ tone = '', children }) {
  return <span className={`owner-tag ${tone}`}>{children}</span>
}

export function Person({ name, sub }) {
  return (
    <span className="owner-person">
      <span className="owner-mark" aria-hidden="true">
        {initials(name)}
      </span>
      <span className="owner-person-copy">
        <strong>{name}</strong>
        {sub ? <small>{sub}</small> : null}
      </span>
    </span>
  )
}

export function QuoteCard({ quote, compact = false }) {
  const { approveQuote, approvedNow } = useCrm()
  const money = quoteMoney(quote)
  const justSent = approvedNow.has(quote.id)
  const tone = quote.status === 'pending' ? 'wait' : quote.status === 'sent' ? 'sent' : 'booked'

  return (
    <article className={`owner-quote ${compact ? 'compact' : 'card'} ${justSent ? 'flipped' : ''}`} id={`quote-${quote.id}`}>
      <div className="owner-quote-top">
        <Person name={quote.homeowner} sub={`${quote.trade} · ${quote.issue}`} />
        <Tag tone={tone}>{STATUS_LABEL[quote.status]}</Tag>
      </div>

      {compact ? (
        <dl className="owner-split-money">
          <div>
            <dt>Parts</dt>
            <dd>{usd(money.parts)}</dd>
          </div>
          <div>
            <dt>Labor</dt>
            <dd>{usd(money.labor)}</dd>
          </div>
          <div>
            <dt>Total</dt>
            <dd>{usd(money.total)}</dd>
          </div>
        </dl>
      ) : (
        <div className="owner-breakdown">
          <h3>Parts</h3>
          <ul>
            {quote.parts.map((line) => (
              <li key={line.name}>
                <span>{line.name}</span>
                <span>{usd(line.amount)}</span>
              </li>
            ))}
          </ul>
          <h3>Labor</h3>
          <ul>
            {quote.labor.map((line) => (
              <li key={line.name}>
                <span>{line.name}</span>
                <span>{usd(line.amount)}</span>
              </li>
            ))}
          </ul>
          <p className="owner-total">
            <span>Total</span>
            <strong>{usd(money.total)}</strong>
          </p>
          <p className="owner-address">{quote.address}</p>
        </div>
      )}

      {quote.status === 'pending' ? (
        <button type="button" className="btn solid owner-approve" onClick={() => approveQuote(quote.id)}>
          Approve & Send
        </button>
      ) : null}
      {justSent ? (
        <p className="owner-confirm" role="status">
          Quote & booking link texted to customer
        </p>
      ) : null}
    </article>
  )
}
