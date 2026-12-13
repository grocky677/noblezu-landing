import { useCallback, useEffect, useLayoutEffect, useMemo, useState } from 'react'
import { flushSync } from 'react-dom'

import { clearOwnerSession } from './auth'
import { STORAGE_KEYS } from './config'
import {
  BOOKINGS,
  CLIENTS,
  PAGES,
  QUOTES,
  THREADS,
  TODAY,
  WALKTHROUGHS,
  clientById,
  clock,
  money,
  quoteTotal,
  registerLiveClients,
} from './data'
import Icon from './icons'
import { plainKey } from './lib/keys'
import { liquidSwitch } from './lib/themeTransition'
import { loadLivePack, mergeLiveQuotes, mergeLiveThreads, mergeLiveWalks, watchLiveIntake } from './liveDesk'
import { loadProfile, PROFILE_KEY } from './profile'
import { Calendar, Clients, CommandPalette, Messages, Overview, Reviews, Settings } from './pages'
import { JobReview } from './review'
import { registerLiveDetails } from './reviews'
import { DashContext } from './store'

const PAGE_VIEWS = new Set([...PAGES.map((page) => page.id), 'settings'])

function storedTheme() {
  try {
    const value = localStorage.getItem(STORAGE_KEYS.theme)
    return value === 'light' || value === 'dark' ? value : 'dark'
  } catch {
    return 'dark'
  }
}

function readView() {
  const id = window.location.hash.replace(/^#\/?/, '')
  if (id === 'dashboard') return 'overview'
  if (id === 'quotes' || id === 'walkthroughs') return 'reviews'
  return PAGE_VIEWS.has(id) ? id : 'overview'
}

const VIEWS = {
  overview: Overview,
  reviews: Reviews,
  clients: Clients,
  messages: Messages,
  calendar: Calendar,
  settings: Settings,
}

export default function App() {
  const [theme, setTheme] = useState(storedTheme)
  const [view, setView] = useState(readView)
  const [livePack, setLivePack] = useState(loadLivePack)
  const [quotes, setQuotes] = useState(() => mergeLiveQuotes(QUOTES, loadLivePack().quotes))
  const [walkthroughs, setWalkthroughs] = useState(() => mergeLiveWalks(WALKTHROUGHS, loadLivePack().walks))
  const [threads, setThreads] = useState(() => mergeLiveThreads(THREADS, loadLivePack().threads))
  const [sentIds, setSentIds] = useState([])
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [navOpen, setNavOpen] = useState(false)
  const [clientId, setClientId] = useState(null)
  const [bookingId, setBookingId] = useState(null)
  const [walkId, setWalkId] = useState(null)
  const [quoteFocus, setQuoteFocus] = useState(null)
  const [reviewId, setReviewId] = useState(null)
  const [threadId, setThreadId] = useState('owen')
  const [calDay, setCalDay] = useState(TODAY)
  const [profile, setProfileState] = useState(loadProfile)

  const setProfile = useCallback((patch) => {
    setProfileState((prev) => {
      const next = { ...prev, ...patch }
      try {
        localStorage.setItem(PROFILE_KEY, JSON.stringify(next))
      } catch {
        /* private mode */
      }
      return next
    })
  }, [])

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme
    const meta = document.querySelector('meta[name="theme-color"]')
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#101113' : '#f4f5f7')
    try {
      localStorage.setItem(STORAGE_KEYS.theme, theme)
    } catch {
      /* private mode */
    }
  }, [theme])

  const switchTheme = useCallback(
    (origin) => {
      const next = theme === 'dark' ? 'light' : 'dark'
      const button = document.querySelector('[data-theme-toggle]')
      const rect = button?.getBoundingClientRect()
      const x = origin?.x ?? (rect ? rect.left + rect.width / 2 : window.innerWidth - 32)
      const y = origin?.y ?? (rect ? rect.top + rect.height / 2 : 28)
      liquidSwitch(x, y, () => {
        document.documentElement.dataset.theme = next
        flushSync(() => setTheme(next))
      })
    },
    [theme],
  )

  const openReview = useCallback((id) => {
    setReviewId(id)
    setQuoteFocus(id)
    setPaletteOpen(false)
    setNavOpen(false)
  }, [])

  const go = useCallback((id, extra = {}) => {
    setView(id)
    setClientId(extra.clientId ?? null)
    setBookingId(extra.bookingId ?? null)
    setWalkId(extra.walkId ?? null)
    setQuoteFocus(extra.quoteId ?? null)
    setReviewId(extra.quoteId ?? null)
    if (extra.threadId) setThreadId(extra.threadId)
    if (extra.date) setCalDay(extra.date)
    setNavOpen(false)
    setPaletteOpen(false)
    const hash = `#/${id}`
    if (window.location.hash !== hash) window.history.pushState({ view: id }, '', hash)
    window.scrollTo(0, 0)
  }, [])

  const approveQuote = useCallback((id) => {
    const quote = quotes.find((item) => item.id === id)
    if (!quote || quote.status !== 'pending') return
    const client = clientById(quote.clientId)
    const text = `Jet: your quote for ${quote.issue} is approved at ${money(quoteTotal(quote))}. Book a time: https://jet.example/book/${quote.id}`
    setQuotes((list) => list.map((item) => (item.id === id && item.status === 'pending' ? { ...item, status: 'approved', hold: false } : item)))
    setWalkthroughs((list) => list.map((item) => (item.quoteId === id && item.status === 'pending' ? { ...item, status: 'approved' } : item)))
    setSentIds((ids) => (ids.includes(id) ? ids : [...ids, id]))
    setThreads((list) =>
      list.map((thread) =>
        thread.clientId === client.id
          ? {
              ...thread,
              messages: [
                ...thread.messages,
                { id: `sent-${id}`, from: 'jet', text, time: clock(), day: 'Today' },
              ],
            }
          : thread,
      ),
    )
  }, [quotes])

  const updateQuote = useCallback((id, patch) => {
    setQuotes((list) => list.map((item) => (item.id === id ? { ...item, ...patch } : item)))
  }, [])

  const updatePart = useCallback((id, index, amount) => {
    setQuotes((list) =>
      list.map((item) => {
        if (item.id !== id) return item
        return { ...item, parts: item.parts.map((part, i) => (i === index ? { ...part, amount } : part)) }
      }),
    )
  }, [])

  const holdQuote = useCallback((id) => {
    setQuotes((list) => list.map((item) => (item.id === id && item.status === 'pending' ? { ...item, hold: !item.hold } : item)))
  }, [])

  const sendReply = useCallback((id, text) => {
    const body = text.trim()
    if (!body) return
    setThreads((list) =>
      list.map((thread) =>
        thread.clientId === id
          ? {
              ...thread,
              messages: [...thread.messages, { id: `me-${Date.now()}`, from: 'owner', text: body, time: clock(), day: 'Today' }],
            }
          : thread,
      ),
    )
  }, [])

  const signOut = useCallback(() => {
    clearOwnerSession()
    window.location.assign('/login')
  }, [])

  useEffect(() => {
    const onPop = () => setView(readView())
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  useEffect(
    () =>
      watchLiveIntake((pack) => {
        setLivePack(pack)
        setQuotes((current) => mergeLiveQuotes(current, pack.quotes))
        setWalkthroughs((current) => mergeLiveWalks(current, pack.walks))
        setThreads((current) => mergeLiveThreads(current, pack.threads))
      }),
    [],
  )

  useEffect(() => {
    const onKey = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setPaletteOpen((open) => !open)
        return
      }
      if (event.key === 'Escape') {
        if (event.defaultPrevented) return
        if (reviewId) {
          setReviewId(null)
          return
        }
        setPaletteOpen(false)
        setClientId(null)
        setBookingId(null)
        setNavOpen(false)
        return
      }
      if (!plainKey(event) || paletteOpen || reviewId) return
      if (event.key.toLowerCase() === 't') {
        event.preventDefault()
        switchTheme()
        return
      }
      if (/^[1-5]$/.test(event.key)) {
        const page = PAGES[Number(event.key) - 1]
        if (page) go(page.id)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [go, paletteOpen, reviewId, switchTheme])

  useEffect(() => {
    document.body.classList.toggle('lock', paletteOpen || navOpen || Boolean(clientId) || Boolean(bookingId) || Boolean(reviewId))
    return () => document.body.classList.remove('lock')
  }, [paletteOpen, navOpen, clientId, bookingId, reviewId])

  useEffect(() => {
    const page = PAGES.find((item) => item.id === view)
    document.title = `${page?.label ?? 'Settings'} · Jet`
  }, [view])

  registerLiveClients(livePack.clients)
  registerLiveDetails(livePack.details)

  const tradeOn = useCallback((trade) => profile.trades.includes(trade), [profile.trades])
  const shownQuotes = useMemo(() => quotes.filter((quote) => tradeOn(quote.trade)), [quotes, tradeOn])
  const shownWalks = useMemo(() => walkthroughs.filter((item) => tradeOn(item.trade)), [walkthroughs, tradeOn])
  const shownBookings = useMemo(() => BOOKINGS.filter((job) => tradeOn(job.trade)), [tradeOn])
  const shownClients = useMemo(
    () => [...livePack.clients, ...CLIENTS].filter((client) => tradeOn(client.trade)),
    [livePack.clients, tradeOn],
  )
  const shownThreads = useMemo(
    () => threads.filter((thread) => tradeOn(clientById(thread.clientId)?.trade)),
    [threads, tradeOn],
  )
  const pendingCount = shownQuotes.filter((quote) => quote.status === 'pending').length

  const value = useMemo(
    () => ({
      view,
      go,
      theme,
      switchTheme,
      paletteOpen,
      openPalette: () => setPaletteOpen(true),
      closePalette: () => setPaletteOpen(false),
      navOpen,
      setNavOpen,
      signOut,
      quotes: shownQuotes,
      approveQuote,
      sentIds,
      walkthroughs: shownWalks,
      bookings: shownBookings,
      clients: shownClients,
      threads: shownThreads,
      sendReply,
      clientId,
      setClientId,
      bookingId,
      setBookingId,
      walkId,
      quoteFocus,
      threadId,
      calDay,
      profile,
      setProfile,
      openReview,
      reviewId,
      updateQuote,
      updatePart,
      holdQuote,
    }),
    [
      view,
      go,
      theme,
      switchTheme,
      paletteOpen,
      navOpen,
      signOut,
      shownQuotes,
      approveQuote,
      sentIds,
      shownWalks,
      shownBookings,
      shownClients,
      shownThreads,
      sendReply,
      clientId,
      bookingId,
      walkId,
      quoteFocus,
      threadId,
      calDay,
      profile,
      setProfile,
      openReview,
      reviewId,
      updateQuote,
      updatePart,
      holdQuote,
    ],
  )

  const Page = VIEWS[view] ?? Overview
  const ownerLabel = profile.ownerName.trim() || 'Owner'

  return (
    <DashContext.Provider value={value}>
      <div className="shell">
        {navOpen ? <button type="button" className="scrim" aria-label="Close menu" onClick={() => setNavOpen(false)} /> : null}
        <aside className={navOpen ? 'side open' : 'side'} id="owner-nav">
          <div className="brand">
            <span className="mark">J</span>
            <div className="brand-copy">
              <strong data-testid="owner-label">{ownerLabel}</strong>
              <small>{profile.businessName}</small>
            </div>
          </div>
          <nav className="nav" aria-label="Jet owner">
            {PAGES.map((page) => (
              <button
                key={page.id}
                type="button"
                className={view === page.id ? 'nav-btn on' : 'nav-btn'}
                aria-current={view === page.id ? 'page' : undefined}
                onClick={() => go(page.id)}
              >
                <Icon name={page.icon} />
                <span className="nav-label">{page.label}</span>
                {page.id === 'reviews' && pendingCount > 0 ? (
                  <span className="nav-count" data-testid="pending-badge">
                    {pendingCount}
                  </span>
                ) : null}
              </button>
            ))}
          </nav>
          <div className="side-foot">
            <a className="quote-link" href="/quote" target="_blank" rel="noreferrer" data-testid="homeowner-quote-link">
              Homeowner quote link
            </a>
            <button type="button" className="signout" data-testid="sign-out" onClick={signOut}>
              <Icon name="logout" />
              Sign Out
            </button>
          </div>
        </aside>
        <div className="workspace">
          <header className="top">
            <button type="button" className="icon-btn menu-btn" aria-label="Menu" aria-expanded={navOpen} aria-controls="owner-nav" onClick={() => setNavOpen((open) => !open)}>
              <Icon name="menu" />
            </button>
            <div className="spacer" />
            <button type="button" className="cmdk-pill" onClick={() => setPaletteOpen(true)}>
              <Icon name="search" size={18} />
              <span>Search reviews, quotes, homeowners</span>
              <kbd>⌘K</kbd>
            </button>
            <button
              type="button"
              className="icon-btn"
              data-theme-toggle
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              onClick={(event) => switchTheme({ x: event.clientX, y: event.clientY })}
            >
              <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
            </button>
            <button
              type="button"
              className={view === 'settings' ? 'icon-btn on' : 'icon-btn'}
              aria-label="Settings"
              aria-current={view === 'settings' ? 'page' : undefined}
              onClick={() => go('settings')}
            >
              <Icon name="gear" />
            </button>
          </header>
          <main className="page" id="main">
            <Page />
          </main>
        </div>
      </div>
      <CommandPalette />
      {reviewId ? <JobReview quoteId={reviewId} onClose={() => setReviewId(null)} /> : null}
    </DashContext.Provider>
  )
}
