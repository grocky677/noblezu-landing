import { PageHead } from '../../components/ui'
import { useCrm } from '../store'
import { Tag } from './bits'

const TONE = {
  'Walkthrough Sent': 'sent',
  'Estimate Built': 'wait',
  Booked: 'booked',
}

export default function Calls() {
  const { calls } = useCrm()

  return (
    <div className="owner-page">
      <PageHead title="Calls" sub="Intake calls Jet answered, with the outcome of each one." />
      <section className="card owner-listcard">
        <ul className="owner-calls">
          {calls.map((call) => (
            <li key={call.id} className="owner-call">
              <div>
                <strong>{call.caller}</strong>
                <em>{call.trade}</em>
              </div>
              <p>{call.issue}</p>
              <span className="owner-meta">{call.duration}</span>
              <span className="owner-meta">{call.when}</span>
              <Tag tone={TONE[call.outcome] || ''}>{call.outcome}</Tag>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
