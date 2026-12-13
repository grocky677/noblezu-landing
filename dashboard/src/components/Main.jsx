import { useEffect, useState } from 'react'

/** One page. Marks itself "settled" once its entrance has played, so content added later animates in quickly. */
export default function Main({ page: Page, booting }) {
  const [settled, setSettled] = useState(false)
  useEffect(() => {
    const t = window.setTimeout(() => setSettled(true), booting ? 3500 : 1700)
    return () => window.clearTimeout(t)
  }, [booting])
  return (
    <main className={`main ${settled ? 'settled' : ''}`} style={{ '--base': booting ? '1150ms' : '0ms' }}>
      <Page />
    </main>
  )
}
