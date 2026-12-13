import { useCallback, useEffect, useLayoutEffect, useMemo, useState } from 'react'
import { flushSync } from 'react-dom'

import { LogoutModal, ShortcutsModal } from './components/Modals'
import { Toasts } from './components/ui'
import CrmApp from './app/CrmApp'
import { Boot } from './app/Shell'
import { clearOwnerSession } from './auth'
import { TEAM } from './app/data'

import { AppContext } from './lib/store'
import { liquidSwitch } from './lib/themeTransition'
import { uid } from './lib/format'
import { plainKey } from './lib/keys'
import { STORAGE_KEYS } from './config'

const stored = (key, fallback) => {
  try {
    return localStorage.getItem(key) ?? fallback
  } catch {
    return fallback
  }
}

const store = (key, value) => {
  try {
    localStorage.setItem(key, value)
  } catch {
    /* private mode — preferences just will not persist */
  }
}

/** Centre of the first element matching `selector`, used as the origin of the liquid reveal. */
const centreOf = (selector) => {
  const el = document.querySelector(selector)
  if (!el) return undefined
  const r = el.getBoundingClientRect()
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 }
}

export default function App() {
  /* ---------- appearance ---------- */
  const [theme, setTheme] = useState(() => stored(STORAGE_KEYS.theme, 'dark'))
  const [reduceMotion, setReduceMotion] = useState(() => stored(STORAGE_KEYS.motion, 'full') === 'reduced')

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme
    store(STORAGE_KEYS.theme, theme)
  }, [theme])
  useLayoutEffect(() => {
    document.documentElement.dataset.motion = reduceMotion ? 'reduced' : 'full'
    store(STORAGE_KEYS.motion, reduceMotion ? 'reduced' : 'full')
  }, [reduceMotion])

  const switchTheme = useCallback(
    (next, origin) => {
      if (next === theme) return
      const x = origin?.x ?? window.innerWidth / 2
      const y = origin?.y ?? 0
      liquidSwitch(x, y, () => {
        document.documentElement.dataset.theme = next
        flushSync(() => setTheme(next))
      })
    },
    [theme],
  )

  /* ---------- intro choreography (plays on every fresh load) ---------- */
  const [bootKey, setBootKey] = useState(0)
  const [booting, setBooting] = useState(true)
  useEffect(() => {
    const t = window.setTimeout(() => setBooting(false), 3700)
    return () => window.clearTimeout(t)
  }, [bootKey])

  // warm the cache with the team portraits so nothing pops in later
  useEffect(() => {
    const t = window.setTimeout(() => {
      Object.values(TEAM).forEach((p) => {
        if (p.photo) new Image().src = p.photo
      })
    }, 1500)
    return () => window.clearTimeout(t)
  }, [])

  /* ---------- toasts ---------- */
  const [toasts, setToasts] = useState([])
  const dismiss = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), [])
  const toast = useCallback(
    (title, body, opts = {}) => {
      const id = uid()
      setToasts((t) => [...t.slice(-3), { id, title, body, ...opts }])
      window.setTimeout(() => dismiss(id), opts.ms ?? 3400)
    },
    [dismiss],
  )

  /* ---------- app-level modals ---------- */
  const [modal, setModal] = useState(null)
  const openModal = useCallback((type, payload = {}) => setModal({ type, payload }), [])
  const closeModal = useCallback(() => setModal(null), [])

  const restart = useCallback(() => {
    setBooting(true)
    setBootKey((k) => k + 1)
    window.scrollTo(0, 0)
  }, [])
  const signOut = useCallback(() => {
    setModal(null)
    clearOwnerSession()
    window.location.assign('/login')
  }, [])

  /* ---------- single-key shortcuts (press ? for the list) ---------- */
  useEffect(() => {
    const onKey = (e) => {
      if (!plainKey(e)) return
      if (e.key === '?') {
        e.preventDefault()
        setModal((m) => (m?.type === 'shortcuts' ? null : { type: 'shortcuts', payload: {} }))
        return
      }
      if (document.querySelector('.modal-veil')) return
      if (e.key.toLowerCase() === 't') {
        const next = theme === 'dark' ? 'light' : 'dark'
        switchTheme(next, centreOf('.rail-theme'))
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [theme, switchTheme])

  const ctx = useMemo(
    () => ({ booting, theme, switchTheme, reduceMotion, setReduceMotion, replayIntro: restart, toast, openModal, signOut }),
    [booting, theme, switchTheme, reduceMotion, restart, toast, openModal, signOut],
  )

  return (
    <AppContext.Provider value={ctx}>
      {booting && !reduceMotion ? <Boot key={`boot-${bootKey}`} /> : null}
      <CrmApp key={bootKey} booting={booting} />
      <LogoutModal open={modal?.type === 'logout'} onClose={closeModal} />
      <ShortcutsModal open={modal?.type === 'shortcuts'} onClose={closeModal} />
      <Toasts items={toasts} onDismiss={dismiss} />
    </AppContext.Provider>
  )
}
