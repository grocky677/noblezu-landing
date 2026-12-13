import { useEffect } from 'react'
import { PageHead } from '../../components/ui'
import { usd } from '../../lib/format'
import { useCrm } from '../store'
import { Tag } from './bits'

const TONE = {
  'Needs review': 'wait',
  Live: 'live',
  Complete: 'booked',
}

export default function Walkthroughs() {
  const { walkthroughs, go, params } = useCrm()

  useEffect(() => {
    if (!params.id) return
    document.getElementById(`walk-${params.id}`)?.scrollIntoView({ block: 'nearest' })
  }, [params.id])

  return (
    <div className="owner-page">
      <PageHead title="Video Walkthroughs" sub="Live and finished camera inspections, with what Jet saw on the job." />
      <div className="owner-cards">
        {walkthroughs.map((walk) => (
          <article key={walk.id} id={`walk-${walk.id}`} className={`card owner-walk ${params.id === walk.id ? 'focus' : ''}`}>
            <header className="owner-quote-top">
              <div>
                <strong>{walk.homeowner}</strong>
                <p>
                  {walk.trade} · {walk.when}
                </p>
              </div>
              <Tag tone={TONE[walk.status] || ''}>
                {walk.status === 'Live' ? <i className="owner-live" aria-hidden="true" /> : null}
                {walk.status}
              </Tag>
            </header>
            <h3>{walk.equipment}</h3>
            <p className="owner-notes">{walk.notes}</p>
            <dl className="owner-split-money">
              <div>
                <dt>Parts</dt>
                <dd>{usd(walk.parts)}</dd>
              </div>
              <div>
                <dt>Labor</dt>
                <dd>{usd(walk.labor)}</dd>
              </div>
              <div>
                <dt>Clip</dt>
                <dd>{walk.duration}</dd>
              </div>
            </dl>
            {walk.quoteId ? (
              <button type="button" className="owner-textlink" onClick={() => go('quotes', { id: walk.quoteId })}>
                View quote {walk.quoteId}
              </button>
            ) : (
              <p className="owner-quiet">Estimate still open</p>
            )}
          </article>
        ))}
      </div>
    </div>
  )
}
