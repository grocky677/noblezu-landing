import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Main from '../components/Main'
import { useApp } from '../lib/store'
import { plainKey } from '../lib/keys'
import { uid, usd } from '../lib/format'
import { viewTransition } from '../lib/motion'
import { burst } from '../lib/burst'
import { useStageFx } from '../lib/stagefx'
import { CrmContext } from './store'
import { DealModal, LeadModal, MeetingModal, NoteModal, QuoteModal, TaskModal } from './Modals'
import { CommandPalette, Rail, TopBar } from './Shell'
import { ORDER, RAIL, VIEWS, pageFor, preloadPage } from './navigation'
import * as data from './data'
import * as crm from './crm'

/** #/quotes → 'quotes', so a refresh or a shared link opens the same page. */
const Blank = () => null

const viewFromHash = () => {
  const id = window.location.hash.replace(/^#\/?/, '')
  return ORDER.includes(id) ? id : 'dashboard'
}

export default function CrmApp({ booting }) {
  const { toast } = useApp()
  const [view, setView] = useState(viewFromHash)
  const [params, setParams] = useState({})
  const [apps, setApps] = useState(data.APPS)
  const [slack, setSlack] = useState(16)
  const [notes, setNotes] = useState(data.NOTES)
  const [meetings, setMeetings] = useState(data.MEETINGS)
  const [projects, setProjects] = useState(data.PROJECTS)
  const [clients] = useState(data.CLIENTS)
  const [quotes, setQuotes] = useState(data.QUOTES)
  const [notifications, setNotifications] = useState(data.FX_NOTIFICATIONS)
  const [activity, setActivity] = useState(data.ACTIVITY)
  const [deals, setDeals] = useState(crm.DEALS)
  const [leads, setLeads] = useState(crm.LEADS)
  const [tasks, setTasks] = useState(crm.TASKS)
  const [members, setMembers] = useState(data.MEMBERS)
  const [modal, setModal] = useState(null)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const openFx = useCallback((type, payload = {}) => setModal({ type, payload }), [])
  const closeFx = useCallback(() => setModal(null), [])
  const openPalette = useCallback(() => setPaletteOpen(true), [])
  const closePalette = useCallback(() => setPaletteOpen(false), [])

  useStageFx()

  /* ---------- routing: one hash per page; pages slide in the direction you travel (v22) ---------- */
  const viewNow = useRef(view)
  const travelRef = useRef(null)
  const travel = useCallback((id, p = {}) => {
    const from = viewNow.current
    setParams(p)
    if (id === from) return
    // a page that hasn't loaded yet: fetch it first, then travel (only ever happens once per page)
    if (!pageFor(id)) {
      preloadPage(id).then(() => travelRef.current?.(id, p))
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

  // the page in the URL at start-up may not be loaded yet; render as soon as it is
  const [, setLoadedTick] = useState(0)
  useEffect(() => {
    if (!pageFor(view)) preloadPage(view).then(() => setLoadedTick((n) => n + 1))
  }, [view])
  // fetch every other page in the background once the intro has played, so navigation stays instant
  useEffect(() => {
    const t = window.setTimeout(() => ORDER.forEach(preloadPage), booting ? 4500 : 1500)
    return () => window.clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const go = useCallback(
    (id, p = {}) => {
      travel(id, p)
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

  /** Adds a line to the Team Activity feed on the dashboard. */
  const log = useCallback((entry) => {
    setActivity((list) => [{ id: uid(), who: 'me', tone: 'orange', at: Date.now(), ...entry }, ...list].slice(0, 30))
  }, [])

  /* ---------- keyboard: ⌘K palette, 1–9 pages, N quote, D deal, L lead (press ? for the list) ---------- */
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen((o) => !o)
        return
      }
      if (!plainKey(e) || paletteOpen || document.querySelector('.modal-veil')) return
      const k = e.key.toLowerCase()
      if (/^[1-9]$/.test(e.key) && RAIL[Number(e.key) - 1]) go(RAIL[Number(e.key) - 1].id)
      else if (k === 'n') {
        e.preventDefault()
        openFx('quote')
      } else if (k === 'd') {
        e.preventDefault()
        openFx('deal')
      } else if (k === 'l') {
        e.preventDefault()
        openFx('lead')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [go, openFx, paletteOpen])

  /* ---------- projects & quotes ---------- */
  const bumpProject = useCallback(
    (p) => {
      if (p.progress >= 100) return
      const next = Math.min(100, p.progress + 10)
      setProjects((all) => all.map((x) => (x.id === p.id ? { ...x, progress: next, status: next >= 100 ? 'done' : x.status } : x)))
      log(next >= 100 ? { icon: 'check', tone: 'green', text: `delivered ${p.name} 🎉` } : { icon: 'arrowUp', text: `pushed ${p.name} to ${next}%` })
      toast(next >= 100 ? 'Project delivered 🎉' : 'Progress updated', `${p.name} · ${next}%`, { icon: next >= 100 ? 'check' : 'arrowUp' })
    },
    [toast, log],
  )

  const addQuote = useCallback(
    (q) => {
      setQuotes((list) => {
        const max = Math.max(...list.map((x) => Number(x.id.replace(/\D/g, ''))))
        return [{ id: `Q-${max + 1}`, status: 'draft', date: new Date().toISOString().slice(0, 10), ...q }, ...list]
      })
      log({ icon: 'receipt', text: `drafted a ${usd(q.amount)} quote for ${q.client}` })
      toast('Quote created', `${q.title} · ${usd(q.amount)}`, { icon: 'receipt' })
    },
    [toast, log],
  )

  /* ---------- CRM: deals ---------- */
  const celebrate = () => burst(window.innerWidth / 2, window.innerHeight * 0.38, { kind: 'confetti', count: 80 })

  const addDeal = useCallback(
    (d) => {
      let id = ''
      setDeals((list) => {
        id = `D-${Math.max(...list.map((x) => Number(x.id.slice(2)))) + 1}`
        return [...list, { id, country: crm.countryOf(d.company), created: 0, closed: null, reached: crm.stageIndex(d.stage), expected: 30, ...d }]
      })
      log({ icon: 'kanban', text: `opened a ${usd(d.value)} deal with ${d.company}` })
      toast('Deal created', `${d.company} · ${usd(d.value)} · ${crm.stageOf(d.stage).label}`, { icon: 'kanban' })
      return id
    },
    [toast, log],
  )

  const moveDeal = useCallback(
    (deal, stage) => {
      if (deal.stage === stage) return
      const closing = stage === 'won' || stage === 'lost'
      setDeals((list) =>
        list.map((d) =>
          d.id === deal.id
            ? {
                ...d,
                stage,
                reached: stage === 'won' ? 4 : crm.OPEN_STAGES.includes(stage) ? Math.max(d.reached, crm.stageIndex(stage)) : d.reached,
                closed: closing ? 0 : null,
                expected: closing || d.expected > 0 ? d.expected : 14,
              }
            : d,
        ),
      )
      const label = crm.stageOf(stage).label
      if (stage === 'won') {
        log({ icon: 'check', tone: 'green', text: `won ${deal.company} · ${usd(deal.value)} 🎉` })
        toast('Deal won 🎉', `${deal.company} · ${usd(deal.value)}`, { icon: 'check' })
        celebrate()
      } else if (stage === 'lost') {
        log({ icon: 'close', tone: '', text: `marked ${deal.company} as lost` })
        toast('Marked as lost', `${deal.company} · ${deal.title}`, { icon: 'close' })
      } else {
        log({ icon: 'arrowRight', text: `moved ${deal.company} to ${label}` })
        toast('Deal moved', `${deal.company} → ${label}`, { icon: 'kanban' })
      }
    },
    [toast, log],
  )

  /* ---------- CRM: leads ---------- */
  const SOURCE_SCORE = { referral: 72, events: 64, linkedin: 58, website: 52, email: 46 }
  const addLead = useCallback(
    (l) => {
      setLeads((list) => {
        const id = `L-${Math.max(...list.map((x) => Number(x.id.slice(2)))) + 1}`
        const score = Math.min(99, (SOURCE_SCORE[l.source] ?? 50) + (l.value > 20000 ? 12 : l.value > 10000 ? 6 : 0))
        return [{ id, country: 'us', status: 'new', created: 0, score, ...l }, ...list]
      })
      log({ icon: 'leads', tone: 'blue', text: `added ${l.name} (${l.company}) as a lead` })
      toast('Lead added', `${l.name} · ${l.company}`, { icon: 'leads' })
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [toast, log],
  )

  const advanceLead = useCallback(
    (lead, to) => {
      setLeads((list) => list.map((l) => (l.id === lead.id ? { ...l, status: to } : l)))
      if (to === 'converted') {
        setDeals((list) => {
          const id = `D-${Math.max(...list.map((x) => Number(x.id.slice(2)))) + 1}`
          return [
            ...list,
            { id, title: 'New opportunity', company: lead.company, country: lead.country, owner: lead.owner, source: lead.source, value: lead.value, stage: 'qualified', reached: 1, created: 0, closed: null, expected: 30 },
          ]
        })
        log({ icon: 'trend', tone: 'green', text: `converted ${lead.name} into a ${usd(lead.value)} deal` })
        toast('Lead converted 🎉', `${lead.company} is now in Qualified on the pipeline`, { icon: 'kanban' })
        celebrate()
      } else {
        const label = crm.LEAD_STATUS.find((s) => s.key === to)?.label
        log({ icon: 'leads', text: `marked ${lead.name} as ${label?.toLowerCase()}` })
        toast(`Lead ${label?.toLowerCase()}`, `${lead.name} · ${lead.company}`, { icon: 'leads' })
      }
    },
    [toast, log],
  )

  /* ---------- CRM: tasks ---------- */
  const toggleTask = useCallback(
    (t) => {
      setTasks((list) => list.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x)))
      if (!t.done) {
        log({ icon: 'check', tone: 'green', text: `completed “${t.title}”` })
        toast('Task done ✓', t.title, { icon: 'check' })
      }
    },
    [toast, log],
  )
  const addTask = useCallback(
    (t) => {
      setTasks((list) => [...list, { id: uid(), done: false, ...t }])
      log({ icon: crm.taskTypeOf(t.type).icon, text: `scheduled “${t.title}” · ${t.company}` })
      toast('Task added', `${t.title} · ${crm.dayLabel(t.due)}`, { icon: 'checkSquare' })
    },
    [toast, log],
  )

  /* ---------- team (v22) ---------- */
  const addMember = useCallback(() => {
    const next = data.INVITES.find((id) => !members.some((m) => m.id === id))
    if (!next) {
      toast('Everyone’s here', 'All your teammates are already on the board.', { icon: 'users' })
      return false
    }
    setMembers((m) => [...m, { id: next, online: true, fresh: true }])
    log({ icon: 'users', tone: 'blue', text: `added ${data.TEAM[next].name} to the team` })
    toast('Member added', `${data.TEAM[next].name} joined your workspace.`, { icon: 'users' })
    return true
  }, [members, toast, log])

  const ctx = useMemo(
    () => ({
      view,
      params,
      go,
      apps,
      setApps,
      slack,
      setSlack,
      notes,
      setNotes,
      meetings,
      setMeetings,
      projects,
      setProjects,
      bumpProject,
      clients,
      quotes,
      setQuotes,
      addQuote,
      notifications,
      setNotifications,
      activity,
      log,
      openFx,
      deals,
      setDeals,
      addDeal,
      moveDeal,
      leads,
      setLeads,
      addLead,
      advanceLead,
      tasks,
      setTasks,
      toggleTask,
      addTask,
      members,
      addMember,
      paletteOpen,
      openPalette,
      closePalette,
      views: VIEWS,
    }),
    [
      view,
      params,
      go,
      apps,
      slack,
      notes,
      meetings,
      projects,
      bumpProject,
      clients,
      quotes,
      addQuote,
      notifications,
      activity,
      log,
      openFx,
      deals,
      addDeal,
      moveDeal,
      leads,
      addLead,
      advanceLead,
      tasks,
      toggleTask,
      addTask,
      members,
      addMember,
      paletteOpen,
      openPalette,
      closePalette,
    ],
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
      <QuoteModal open={modal?.type === 'quote'} onClose={closeFx} />
      <NoteModal open={modal?.type === 'note'} onClose={closeFx} />
      <MeetingModal open={modal?.type === 'meeting'} payload={modal?.payload} onClose={closeFx} />
      <DealModal open={modal?.type === 'deal'} onClose={closeFx} />
      <LeadModal open={modal?.type === 'lead'} onClose={closeFx} />
      <TaskModal open={modal?.type === 'task'} onClose={closeFx} />
    </CrmContext.Provider>
  )
}
