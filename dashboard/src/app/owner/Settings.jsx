import { useState } from 'react'
import { PageHead, Toggle } from '../../components/ui'
import { useApp } from '../../lib/store'
import { readOwnerSession } from '../../auth'
import { OWNER } from '../ownerData'

const NOTIFY_KEY = 'jet-owner-notify'
const NOTIFY_DEFAULT = { calls: true, walks: true, quotes: true, bookings: true }
const NOTIFY_ITEMS = [
  { key: 'calls', label: 'New intake calls', hint: 'When Jet finishes a homeowner call' },
  { key: 'walks', label: 'Walkthrough ready', hint: 'When a camera inspection is ready to review' },
  { key: 'quotes', label: 'Quote needs approval', hint: 'When an estimate is waiting on you' },
  { key: 'bookings', label: 'Booking confirmed', hint: 'When a homeowner picks a time' },
]

function loadNotify() {
  try {
    const raw = localStorage.getItem(NOTIFY_KEY)
    if (!raw) return NOTIFY_DEFAULT
    return { ...NOTIFY_DEFAULT, ...JSON.parse(raw) }
  } catch {
    return NOTIFY_DEFAULT
  }
}

export default function Settings() {
  const { theme, switchTheme } = useApp()
  const session = readOwnerSession()
  const [notify, setNotify] = useState(loadNotify)

  const toggle = (key, on) => {
    setNotify((current) => {
      const next = { ...current, [key]: on }
      try {
        localStorage.setItem(NOTIFY_KEY, JSON.stringify(next))
      } catch {
        /* private mode */
      }
      return next
    })
  }

  return (
    <div className="owner-page">
      <PageHead title="Settings" sub="Profile, theme, and the alerts you want from Jet." />
      <div className="owner-cards">
        <section className="card owner-setting">
          <h2>Profile</h2>
          <dl className="owner-detail">
            <div>
              <dt>Name</dt>
              <dd>{OWNER.name}</dd>
            </div>
            <div>
              <dt>Role</dt>
              <dd>{OWNER.role}</dd>
            </div>
            <div>
              <dt>Email</dt>
              <dd>{session?.email || '—'}</dd>
            </div>
          </dl>
        </section>

        <section className="card owner-setting">
          <h2>Theme</h2>
          <p className="owner-notes">The dashboard opens in dark. Switch any time — the sun and moon control in the sidebar does the same.</p>
          <div className="owner-filters" role="group" aria-label="Theme">
            <button type="button" className={theme === 'dark' ? 'on' : ''} aria-pressed={theme === 'dark'} onClick={(event) => switchTheme('dark', { x: event.clientX, y: event.clientY })}>
              Dark
            </button>
            <button type="button" className={theme === 'light' ? 'on' : ''} aria-pressed={theme === 'light'} onClick={(event) => switchTheme('light', { x: event.clientX, y: event.clientY })}>
              Light
            </button>
          </div>
        </section>

        <section className="card owner-setting">
          <h2>Notifications</h2>
          <ul className="owner-notify">
            {NOTIFY_ITEMS.map((item) => (
              <li key={item.key}>
                <div>
                  <strong>{item.label}</strong>
                  <p>{item.hint}</p>
                </div>
                <Toggle on={notify[item.key]} label={item.label} onChange={(on) => toggle(item.key, on)} />
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  )
}
