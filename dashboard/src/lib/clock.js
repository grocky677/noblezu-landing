import { useEffect, useState } from 'react'

/** A clock that only ticks while `active` — used by the live parts of the dashboard to repaint. */
export function useNow(active, every = 1000) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!active) return undefined
    const t = window.setInterval(() => setNow(Date.now()), every)
    return () => window.clearInterval(t)
  }, [active, every])
  return now
}
