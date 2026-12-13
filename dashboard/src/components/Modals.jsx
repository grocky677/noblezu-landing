import Icon from './Icon'
import { Modal } from './ui'
import { useApp } from '../lib/store'
import { BRAND } from '../config'

export function LogoutModal({ open, onClose }) {
  const { signOut } = useApp()
  return (
    <Modal open={open} onClose={onClose} title={`Log out of ${BRAND.short}?`} width={400}>
      <div className="logout-body">
        <span className="logout-ic">
          <Icon name="logout" size={26} />
        </span>
        <p>Your projects, quotes and notes are saved.</p>
        <div className="row-btns">
          <button type="button" className="btn lg" onClick={onClose}>
            Stay signed in
          </button>
          <button type="button" className="btn solid lg" onClick={signOut}>
            Log out
          </button>
        </div>
      </div>
    </Modal>
  )
}

const SHORTCUTS = [
  { keys: ['⌘', 'K'], label: 'Command palette — pages, actions, deals' },
  { keys: ['1', '–', '9'], label: 'Go to a page in the dock' },
  { keys: ['D'], label: 'New deal' },
  { keys: ['L'], label: 'Add lead' },
  { keys: ['N'], label: 'New quote' },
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
