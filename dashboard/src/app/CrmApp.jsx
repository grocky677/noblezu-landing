import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Main from '../components/Main'
import { useApp } from '../lib/store'
import { plainKey } from '../lib/keys'
import { uid, usd } from '../lib/format'
import { viewTransition } from '../lib/motion'
import { useStageFx } from '../lib/stagefx'
import { CrmContext } from './store'
import { CommandPalette, Rail, TopBar } from './Shell'
import { ORDER, RAIL, VIEWS, pageFor, preloadPage } from './navigation'
import { BOOKINGS, CALLS, LEADS, NOTIFICATIONS, QUOTES, THREADS, WALKTHROUGHS, quoteMoney } from './ownerData'

const Blank = () => null

const viewFromHash = () => {
  const id = window.location.hash.replace(/^#\/?/, '')
  return ORDER.includes(id) ? id : 'dashboard'
}

export default function CrmApp({ booting }) {
  const { toast } = useApp()
  const [view, setView] = useState(viewFromHash)
  const [params, setParams] = useState({})
  const [quotes, setQuotes] = useState(QUOTES)
  const [threads, setThreads] = useState(THREADS)
  const [notifications, setNotifications] = useState(NOTIFICATIONS)
  const [approvedNow, setApprovedNow] = useState(() => new Set())
  const [paletteOpen, setPaletteOpen] = useState(false)
  const openPalette = useCallback(() => setPaletteOpen(true), [])
  const closePalette = useCallback(() => setPaletteOpen(false), [])
  const quotesRef = useRef(quotes)
  quotesRef.current = quotes

  useStageFx()

  const viewNow = useRef(view)
  const travelRef = useRef(null)
  const travel = useCallback((id, nextParams = {}) => {
    const from = viewNow.current
    setParams(nextParams)
    if (id === from) return
    if (!pageFor(id)) {
      preloadPage(id).then(() => travelRef.current?.(id, nextParams))
      return
    }
    viewNow.current = id
    document.documentElement.dataset.dir = ORDER.indexOf(id) > ORDER.indexOf(from) ? 'down' : 'up'
    viewTransition(() => {
      setView(id)
      window.scrollTo(0, 0)
    }, 'page')
  }, [])
  useEffect(() => {
    travelRef.current = travel
  }, [travel])

  const [, setLoadedTick] = useState(0)
  useEffect(() => {
    if (!pageFor(view)) preloadPage(view).then(() => setLoadedTick((n) => n + 1))
  }, [view])
  useEffect(() => {
    const timer = window.setTimeout(() => ORDER.forEach(preloadPage), booting ? 4500 : 1500)
    return () => window.clearTimeout(timer)
  }, [booting])

  const go = useCallback(
    (id, nextParams = {}) => {
      travel(id, nextParams)
      if (window.location.hash !== `#/${id}`) window.history.pushState(null, '', `#/${id}`)
    },
    [travel],
  )
  useEffect(() => {
    const onHash = () => travel(viewFromHash())
    window.addEventListener('popstate', onHash)
    window.addEventListener('hashchange', onHash)
    return () => {
      window.removeEventListener('popstate', onHash)
      window.removeEventListener('hashchange', onHash)
    }
  }, [travel])

  useEffect(() => {
    const onKey = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setPaletteOpen((open) => !open)
        return
      }
      if (!plainKey(event) || paletteOpen || document.querySelector('.modal-veil')) return
      if (/^[1-9]$/.test(event.key) && RAIL[Number(event.key) - 1]) go(RAIL[Number(event.key) - 1].id)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [go, paletteOpen])

  const approveQuote = useCallback(
    (id) => {
      const current = quotesRef.current.find((quote) => quote.id === id)
      if (!current || current.status !== 'pending') return
      const nextQuotes = quotesRef.current.map((quote) => (quote.id === id ? { ...quote, status: 'sent' } : quote))
      quotesRef.current = nextQuotes
      setQuotes(nextQuotes)
      setApprovedNow((prev) => {
        const next = new Set(prev)
        next.add(id)
        return next
      })
      const lead = LEADS.find((item) => item.name === current.homeowner)
      const total = usd(quoteMoney(current).total)
      const time = new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
      if (lead) {
        setThreads((all) => ({
          ...all,
          [lead.id]: [
            ...(all[lead.id] || []),
            {
              id: uid(),
              from: 'jet',
              time,
              text: `${lead.name.split(' ')[0]} — Jayver approved your estimate for ${current.issue}. Total ${total}. Book a time: jet.app/book/${lead.id}`,
            },
          ],
        }))
      }
      setNotifications((list) => [
        { id: uid(), icon: 'send', tone: 'mint', title: 'Quote texted', body: `${current.homeowner} · ${total}`, time: 'Now', unread: true },
        ...list,
      ])
      toast('Approved & Sent', 'Quote & booking link texted to customer', { icon: 'send' })
    },
    [toast],
  )

  const replyToLead = useCallback((id, text) => {
    const trimmed = text.trim()
    if (!trimmed) return
    const time = new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
    setThreads((all) => ({
      ...all,
      [id]: [...(all[id] || []), { id: uid(), from: 'owner', time, text: trimmed }],
    }))
  }, [])

  const ctx = useMemo(
    () => ({
      view,
      params,
      go,
      quotes,
      approveQuote,
      approvedNow,
      calls: CALLS,
      walkthroughs: WALKTHROUGHS,
      leads: LEADS,
      threads,
      replyToLead,
      bookings: BOOKINGS,
      notifications,
      setNotifications,
      paletteOpen,
      openPalette,
      closePalette,
    }),
    [view, params, go, quotes, approveQuote, approvedNow, threads, replyToLead, notifications, paletteOpen, openPalette, closePalette],
  )

  const page = pageFor(view) ?? Blank

  return (
    <CrmContext.Provider value={ctx}>
      <div className="fx-frame">
        <div className="fx-shell" style={{ '--base': booting ? '1150ms' : '0ms' }}>
          <Rail views={VIEWS} />
          <div className="fx-body">
            <TopBar views={VIEWS} />
            <Main key={view} page={page} booting={booting} />
          </div>
        </div>
      </div>
      <CommandPalette views={VIEWS} />
    </CrmContext.Provider>
  )
}
