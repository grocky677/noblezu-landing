import Icon from './Icon'
import { Modal } from './ui'
import { useApp } from '../lib/store'
import { BRAND } from '../config'

export function LogoutModal({ open, onClose }) {
  const { signOut } = useApp()
  return (
    <Modal open={open} onClose={onClose} title={`Sign out of ${BRAND.short}?`} width={400}>
      <div className="logout-body">
        <span className="logout-ic">
          <Icon name="logout" size={26} />
        </span>
        <p>You’ll return to the owner sign-in page.</p>
        <div className="row-btns">
          <button type="button" className="btn lg" onClick={onClose}>
            Stay signed in
          </button>
          <button type="button" className="btn solid lg" onClick={signOut}>
            Sign Out
          </button>
        </div>
      </div>
    </Modal>
  )
}

const SHORTCUTS = [
  { keys: ['⌘', 'K'], label: 'Command palette — pages, calls, and quotes' },
  { keys: ['1', '–', '6'], label: 'Go to an owner page' },
  { keys: ['T'], label: 'Toggle light / dark' },
  { keys: ['?'], label: 'Show this list' },
  { keys: ['Esc'], label: 'Close any dialog' },
]

/** The “?” sheet: every keyboard shortcut in the dashboard. */
export function ShortcutsModal({ open, onClose }) {
  return (
    <Modal open={open} onClose={onClose} title="Keyboard shortcuts" sub="Get around without the mouse" width={420}>
      <ul className="keys-list">
        {SHORTCUTS.map((r, i) => (
          <li key={r.label} style={{ '--i': i }}>
            <span>{r.label}</span>
            <span className="keys">
              {r.keys.map((k) => (k === '–' ? <em key={k}>–</em> : <kbd key={k}>{k}</kbd>))}
            </span>
          </li>
        ))}
      </ul>
    </Modal>
  )
}
