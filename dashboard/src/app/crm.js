/* ------------------------------------------------------------------
   CRM data for Jet: deals, leads and tasks, plus the maths that
   turns them into every number and chart on the dashboard.

   The demo data is generated from a fixed seed, so it is the same on
   every load, and every date is relative to today, so the latest
   month always has data. Because the charts are computed from the
   deal list, moving a deal on the Pipeline page or converting a lead
   updates the dashboard straight away.
   ------------------------------------------------------------------ */
import { MONTHS } from '../lib/format'
import { TEAM } from './data'

/** Small seeded random generator (mulberry32). */
function seeded(seed) {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const pickWeighted = (rand, items) => {
  const total = items.reduce((a, x) => a + x.w, 0)
  let r = rand() * total
  for (const x of items) {
    r -= x.w
    if (r <= 0) return x
  }
  return items[items.length - 1]
}

/* ---------------- reference lists ---------------- */
export const STAGES = [
  { key: 'lead', label: 'New lead', prob: 10 },
  { key: 'qualified', label: 'Qualified', prob: 25 },
  { key: 'proposal', label: 'Proposal', prob: 50 },
  { key: 'negotiation', label: 'Negotiation', prob: 75 },
  { key: 'won', label: 'Won', prob: 100 },
  { key: 'lost', label: 'Lost', prob: 0 },
]
export const OPEN_STAGES = ['lead', 'qualified', 'proposal', 'negotiation']
export const stageIndex = (key) => STAGES.findIndex((s) => s.key === key)
export const stageOf = (key) => STAGES.find((s) => s.key === key) ?? STAGES[0]
export const isOpen = (d) => OPEN_STAGES.includes(d.stage)

export const OWNERS = ['me', 'ava', 'leo', 'zoe', 'omar', 'nina', 'sam']

export const SOURCES = [
  { key: 'website', label: 'Website', w: 30 },
  { key: 'referral', label: 'Referral', w: 23 },
  { key: 'linkedin', label: 'LinkedIn', w: 20 },
  { key: 'email', label: 'Email campaign', w: 15 },
  { key: 'events', label: 'Events', w: 12 },
]
export const sourceOf = (key) => SOURCES.find((s) => s.key === key) ?? SOURCES[0]

export const REGIONS = [
  { key: 'na', label: 'North America', countries: ['us', 'ca'] },
  { key: 'eu', label: 'Europe', countries: ['gb', 'de', 'fr', 'nl'] },
  { key: 'apac', label: 'Asia Pacific', countries: ['jp', 'in'] },
  { key: 'me', label: 'Middle East', countries: ['ae'] },
  { key: 'latam', label: 'Latin America', countries: ['br'] },
]
export const regionOf = (country) => REGIONS.find((r) => r.countries.includes(country)) ?? REGIONS[0]

export const COMPANIES = [
  { name: 'Mazla Inc.', country: 'us', w: 9 },
  { name: 'Orbit Studio', country: 'de', w: 7 },
  { name: 'Northwind', country: 'gb', w: 6 },
  { name: 'Helios', country: 'jp', w: 7 },
  { name: 'Lumen', country: 'in', w: 4 },
  { name: 'Atlas Corp', country: 'us', w: 6 },
  { name: 'Pinecone', country: 'gb', w: 3 },
  { name: 'Vertex Labs', country: 'us', w: 6 },
  { name: 'Bluebird Health', country: 'ca', w: 4 },
  { name: 'Quanta Systems', country: 'de', w: 5 },
  { name: 'Nimbus Cloud', country: 'nl', w: 4 },
  { name: 'Kestrel Logistics', country: 'fr', w: 4 },
  { name: 'Solace Hotels', country: 'ae', w: 3 },
  { name: 'Brightline Media', country: 'us', w: 5 },
  { name: 'Ferro Motors', country: 'br', w: 3 },
  { name: 'Zenith Retail', country: 'gb', w: 4 },
  { name: 'Cobalt Bank', country: 'ae', w: 2 },
  { name: 'Arcadia Games', country: 'jp', w: 3 },
  { name: 'Monarch Foods', country: 'fr', w: 3 },
  { name: 'Sakura Mobile', country: 'jp', w: 3 },
  { name: 'Tata Bright', country: 'in', w: 3 },
  { name: 'Maple & Co', country: 'ca', w: 3 },
]
export const countryOf = (company) => COMPANIES.find((c) => c.name === company)?.country ?? 'us'

const DEAL_TYPES = [
  'CRM rollout',
  'Annual licence',
  'Website redesign',
  'Onboarding package',
  'Data migration',
  'Support renewal',
  'Analytics add-on',
  'Mobile app build',
  'Seat expansion',
  'Brand refresh',
  'API integration',
  'Training workshop',
]

/* ---------------- time buckets ----------------
   A bucket is a 30-day window counted back from today: bucket 0 is the
   last 30 days, bucket 1 the 30 days before that, and so on. Each is
   labelled with the month it ends in. */
export const BUCKET = 30.44
export const bucketOf = (dayOffset) => Math.floor(-dayOffset / BUCKET)
export const bucketLabel = (b) => {
  const d = new Date()
  d.setDate(d.getDate() - Math.round(b * BUCKET))
  return MONTHS[d.getMonth()]
}
/** Day offset → Date. */
export const dayToDate = (offset) => {
  const d = new Date()
  d.setHours(12, 0, 0, 0)
  d.setDate(d.getDate() + offset)
  return d
}
export const dayLabel = (offset) => {
  if (offset === 0) return 'Today'
  if (offset === -1) return 'Yesterday'
  if (offset === 1) return 'Tomorrow'
  const d = dayToDate(offset)
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`
}

/** 'You' for the signed-in rep, otherwise the teammate's first name. */
export const firstName = (id) => (id === 'me' ? 'You' : (TEAM[id]?.name.split(' ')[0] ?? id))

/** Pill tone for a task's due date: red when overdue, amber when due today. */
export const dueTone = (task) => (task.done ? '' : task.due < 0 ? 'red' : task.due === 0 ? 'amber' : '')

/* ---------------- deals ---------------- */
const MONTHS_OF_HISTORY = 24

function makeDeals() {
  const rand = seeded(2911)
  const ownerW = OWNERS.map((o, i) => ({ o, w: [16, 15, 14, 13, 12, 11, 10][i] }))
  const raw = []
  // wins are handed out by error diffusion rather than a coin flip per deal,
  // so the monthly totals move like a real business instead of jumping around
  let winCarry = 0.5
  // three extra months of history up front, so the oldest charted month already has deals closing in it
  for (let b = MONTHS_OF_HISTORY + 2; b >= 0; b--) {
    const growth = Math.max(0, (MONTHS_OF_HISTORY - 1 - b) / (MONTHS_OF_HISTORY - 1)) // 0 → 1, oldest → newest
    const count = Math.round(14 + growth * 4 + rand() * 2)
    for (let k = 0; k < count; k++) {
      const created = -Math.floor(b * BUCKET + rand() * BUCKET)
      const company = pickWeighted(rand, COMPANIES)
      const source = pickWeighted(rand, SOURCES).key
      const owner = pickWeighted(rand, ownerW).o
      const size = rand()
      const value = Math.round(((7000 + size * size * 30000) * (1 + growth * 0.14)) / 100) * 100
      const cycle = 18 + Math.floor(rand() * 54)
      const age = -created
      let stage
      let reached
      let closed = null
      if (age > cycle) {
        // referrals and events close a little more often
        const winP = 0.42 + (source === 'referral' ? 0.14 : source === 'events' ? 0.05 : 0) + growth * 0.04
        winCarry += winP
        if (winCarry >= 1) {
          winCarry -= 1
          stage = 'won'
          reached = 4
        } else {
          stage = 'lost'
          reached = Math.min(3, Math.floor(rand() * rand() * 4.6))
        }
        closed = created + cycle
      } else {
        const p = age / cycle
        reached = p < 0.25 ? 0 : p < 0.5 ? 1 : p < 0.78 ? 2 : 3
        stage = OPEN_STAGES[reached]
      }
      raw.push({
        title: DEAL_TYPES[Math.floor(rand() * DEAL_TYPES.length)],
        company: company.name,
        country: company.country,
        owner,
        source,
        value,
        stage,
        reached,
        created,
        closed,
        expected: created + cycle,
      })
    }
  }
  raw.sort((a, b) => a.created - b.created)
  return raw.map((d, i) => ({ id: `D-${3001 + i}`, ...d }))
}

export const DEALS = makeDeals()

/* Monthly targets and rep quotas, scaled to the generated history. */
const revenueByBucket = Array.from({ length: MONTHS_OF_HISTORY }, () => 0)
DEALS.forEach((d) => {
  if (d.stage === 'won') revenueByBucket[Math.min(MONTHS_OF_HISTORY - 1, bucketOf(d.closed))] += d.value
})
const avgMonthly = revenueByBucket.slice(0, 12).reduce((a, v) => a + v, 0) / 12
/** Target for bucket b (0 = last 30 days). Newer months carry a higher target. */
export const TARGETS = revenueByBucket.map((_, b) => Math.round((avgMonthly * (1.06 - b * 0.018)) / 5000) * 5000)
export const MONTHLY_QUOTA = Math.round(avgMonthly / OWNERS.length / 1000) * 1000

/* ---------------- leads ---------------- */
const FIRST = ['Maya', 'Ethan', 'Priya', 'Lucas', 'Hana', 'Noah', 'Amara', 'Felix', 'Sofia', 'Kai', 'Layla', 'Jonas', 'Chloe', 'Arjun', 'Elena', 'Marco', 'Ines', 'Ryan', 'Yuki', 'Omar', 'Grace', 'Theo', 'Nadia', 'Leon']
const LAST = ['Patel', 'Novak', 'Kim', 'Silva', 'Berg', 'Okafor', 'Rossi', 'Dubois', 'Tanaka', 'Weber', 'Haddad', 'Lopez', 'Murphy', 'Sato', 'Fischer', 'Khan']
const LEAD_COMPANIES = [
  { name: 'Orchid Labs', country: 'us' },
  { name: 'Granite Partners', country: 'gb' },
  { name: 'Lighthouse Edu', country: 'ca' },
  { name: 'Corvid Security', country: 'de' },
  { name: 'Saffron Kitchens', country: 'in' },
  { name: 'Tidal Energy', country: 'nl' },
  { name: 'Aurora Travel', country: 'fr' },
  { name: 'Mesa Robotics', country: 'us' },
  { name: 'Kiyomi Design', country: 'jp' },
  { name: 'Dune Ventures', country: 'ae' },
  { name: 'Verde Farms', country: 'br' },
  { name: 'Polaris Fintech', country: 'gb' },
  { name: 'Harbor Health', country: 'us' },
  { name: 'Nova Learning', country: 'de' },
]
export const LEAD_STATUS = [
  { key: 'new', label: 'New' },
  { key: 'contacted', label: 'Contacted' },
  { key: 'qualified', label: 'Qualified' },
  { key: 'unqualified', label: 'Unqualified' },
  { key: 'converted', label: 'Converted' },
]

function makeLeads() {
  const rand = seeded(77)
  return Array.from({ length: 30 }, (_, i) => {
    const company = LEAD_COMPANIES[Math.floor(rand() * LEAD_COMPANIES.length)]
    const first = FIRST[Math.floor(rand() * FIRST.length)]
    const last = LAST[Math.floor(rand() * LAST.length)]
    const score = Math.round(18 + rand() * 80)
    const created = -Math.floor(rand() * rand() * 40)
    const roll = rand()
    const status = score > 72 && roll > 0.3 ? 'qualified' : score < 30 && roll > 0.4 ? 'unqualified' : created < -2 && roll > 0.25 ? 'contacted' : 'new'
    return {
      id: `L-${501 + i}`,
      name: `${first} ${last}`,
      email: `${first.toLowerCase()}.${last.toLowerCase()}@${company.name.toLowerCase().replace(/[^a-z]/g, '')}.com`,
      company: company.name,
      country: company.country,
      source: pickWeighted(rand, SOURCES).key,
      owner: OWNERS[Math.floor(rand() * OWNERS.length)],
      score,
      status,
      value: Math.round((4000 + rand() * 46000) / 500) * 500,
      created,
    }
  }).sort((a, b) => b.created - a.created || b.score - a.score)
}
export const LEADS = makeLeads()

/* ---------------- tasks ---------------- */
export const TASK_TYPES = [
  { key: 'call', label: 'Call', icon: 'phone' },
  { key: 'email', label: 'Email', icon: 'mail' },
  { key: 'meeting', label: 'Meeting', icon: 'video' },
  { key: 'todo', label: 'To-do', icon: 'checkSquare' },
]
export const taskTypeOf = (key) => TASK_TYPES.find((t) => t.key === key) ?? TASK_TYPES[3]

export const TASKS = [
  { id: 't1', type: 'call', title: 'Follow-up call about the renewal', company: 'Helios', due: -2, priority: 'high', owner: 'me', done: false },
  { id: 't2', type: 'email', title: 'Send the revised proposal', company: 'Vertex Labs', due: -1, priority: 'high', owner: 'ava', done: false },
  { id: 't3', type: 'meeting', title: 'Product demo with the ops team', company: 'Quanta Systems', due: 0, priority: 'medium', owner: 'me', done: false },
  { id: 't4', type: 'call', title: 'Discovery call — new lead', company: 'Orchid Labs', due: 0, priority: 'medium', owner: 'leo', done: false },
  { id: 't5', type: 'email', title: 'Share the case study deck', company: 'Northwind', due: 0, priority: 'low', owner: 'zoe', done: true },
  { id: 't6', type: 'todo', title: 'Update close dates in the pipeline', company: 'Internal', due: 1, priority: 'low', owner: 'me', done: false },
  { id: 't7', type: 'meeting', title: 'Contract review with legal', company: 'Mazla Inc.', due: 1, priority: 'high', owner: 'omar', done: false },
  { id: 't8', type: 'call', title: 'Check in after onboarding', company: 'Bluebird Health', due: 2, priority: 'medium', owner: 'nina', done: false },
  { id: 't9', type: 'email', title: 'Quarterly business review invite', company: 'Atlas Corp', due: 3, priority: 'low', owner: 'sam', done: false },
  { id: 't10', type: 'todo', title: 'Prepare pricing for the APAC rollout', company: 'Sakura Mobile', due: 4, priority: 'medium', owner: 'me', done: false },
  { id: 't11', type: 'call', title: 'Negotiate the multi-year discount', company: 'Brightline Media', due: 6, priority: 'high', owner: 'ava', done: false },
  { id: 't12', type: 'email', title: 'Thank-you note after the signing', company: 'Kestrel Logistics', due: -3, priority: 'low', owner: 'leo', done: true },
]

/* ---------------- dashboard maths ---------------- */
const sum = (xs) => xs.reduce((a, v) => a + v, 0)
const change = (now, before) => (before ? Math.round(((now - before) / before) * 100) : 0)

/** Calls, emails and meetings logged per weekday, before scaling for the period and owner. */
const WEEKDAY_BASE = {
  calls: [46, 54, 50, 58, 40, 8, 3],
  emails: [92, 101, 95, 108, 79, 17, 9],
  meetings: [13, 17, 19, 15, 10, 1, 0],
}
const NPS_BY_PERIOD = {
  3: { promoters: 66, passives: 24, detractors: 10, responses: 214, csat: 4.7, prevNps: 51 },
  6: { promoters: 62, passives: 26, detractors: 12, responses: 438, csat: 4.6, prevNps: 47 },
  12: { promoters: 58, passives: 28, detractors: 14, responses: 861, csat: 4.5, prevNps: 41 },
}

/**
 * Every number on the CRM dashboard for `period` buckets (3, 6 or 12)
 * and one owner (or 'all'). Arrays run oldest → newest.
 */
export function computeMetrics(deals, period, owner) {
  const P = period
  const mine = owner === 'all' ? deals : deals.filter((d) => d.owner === owner)
  const labels = Array.from({ length: P }, (_, i) => bucketLabel(P - 1 - i))
  const at = (b) => P - 1 - b
  const zeros = () => Array.from({ length: P }, () => 0)

  const revenue = zeros()
  const won = zeros()
  const lost = zeros()
  const created = zeros()
  const prev = { revenue: 0, won: 0, lost: 0, created: 0, cycle: 0, cycleN: 0 }
  let cycle = 0
  let cycleN = 0
  const spark = { revenue: Array(12).fill(0), created: Array(12).fill(0), won: Array(12).fill(0), lost: Array(12).fill(0), cycle: Array(12).fill(0), cycleN: Array(12).fill(0) }

  for (const d of mine) {
    const cb = bucketOf(d.created)
    if (cb < P) created[at(cb)] += 1
    else if (cb < P * 2) prev.created += 1
    if (cb < 12) spark.created[11 - cb] += 1
    if (d.closed == null) continue
    const b = bucketOf(d.closed)
    const isWon = d.stage === 'won'
    if (b < 12) {
      const k = 11 - b
      if (isWon) {
        spark.revenue[k] += d.value
        spark.won[k] += 1
        spark.cycle[k] += d.closed - d.created
        spark.cycleN[k] += 1
      } else spark.lost[k] += 1
    }
    if (b < P) {
      if (isWon) {
        revenue[at(b)] += d.value
        won[at(b)] += 1
        cycle += d.closed - d.created
        cycleN += 1
      } else lost[at(b)] += 1
    } else if (b < P * 2) {
      if (isWon) {
        prev.revenue += d.value
        prev.won += 1
        prev.cycle += d.closed - d.created
        prev.cycleN += 1
      } else prev.lost += 1
    }
  }

  const totalRevenue = sum(revenue)
  const wonCount = sum(won)
  const lostCount = sum(lost)
  const winRate = wonCount + lostCount ? Math.round((wonCount / (wonCount + lostCount)) * 100) : 0
  const prevWinRate = prev.won + prev.lost ? Math.round((prev.won / (prev.won + prev.lost)) * 100) : 0
  const avgDeal = wonCount ? totalRevenue / wonCount : 0
  const prevAvgDeal = prev.won ? prev.revenue / prev.won : 0
  const avgCycle = cycleN ? Math.round(cycle / cycleN) : 0
  const prevCycle = prev.cycleN ? Math.round(prev.cycle / prev.cycleN) : 0

  const share = owner === 'all' ? 1 : 1 / OWNERS.length
  const target = labels.map((_, i) => Math.round((TARGETS[P - 1 - i] * share) / 1000) * 1000)

  const kpis = [
    { key: 'revenue', label: 'Revenue', value: totalRevenue, money: true, delta: change(totalRevenue, prev.revenue), spark: spark.revenue },
    { key: 'leads', label: 'New leads', value: sum(created), delta: change(sum(created), prev.created), spark: spark.created },
    {
      key: 'winrate',
      label: 'Win rate',
      value: winRate,
      suffix: '%',
      delta: winRate - prevWinRate,
      deltaUnit: 'pts',
      spark: spark.won.map((w, i) => (w + spark.lost[i] ? Math.round((w / (w + spark.lost[i])) * 100) : 0)),
    },
    { key: 'deal', label: 'Avg deal size', value: avgDeal, money: true, delta: change(avgDeal, prevAvgDeal), spark: spark.revenue.map((r, i) => (spark.won[i] ? r / spark.won[i] : 0)) },
    {
      key: 'cycle',
      label: 'Sales cycle',
      value: avgCycle,
      suffix: ' days',
      delta: change(avgCycle, prevCycle),
      lowerIsBetter: true,
      spark: spark.cycle.map((c, i) => (spark.cycleN[i] ? c / spark.cycleN[i] : 0)),
    },
  ]

  // funnel: of the deals opened in the period, how many reached each stage
  const cohort = mine.filter((d) => bucketOf(d.created) < P)
  const funnel = ['Lead', 'Qualified', 'Proposal', 'Negotiation', 'Won'].map((label, k) => ({
    key: label.toLowerCase(),
    label,
    value: cohort.filter((d) => d.reached >= k).length,
  }))

  const sources = SOURCES.map((s) => {
    const list = cohort.filter((d) => d.source === s.key)
    const w = list.filter((d) => d.stage === 'won').length
    const closedN = list.filter((d) => d.closed != null).length
    return { key: s.key, label: s.label, value: list.length, winRate: closedN ? Math.round((w / closedN) * 100) : 0 }
  })

  const wonInPeriod = (list) => list.filter((d) => d.stage === 'won' && bucketOf(d.closed) < P)
  const regions = REGIONS.map((r) => ({
    key: r.key,
    label: r.label,
    flag: r.countries[0],
    value: sum(wonInPeriod(mine.filter((d) => r.countries.includes(d.country))).map((d) => d.value)),
  })).sort((a, b) => b.value - a.value)

  // the leaderboard always ranks the whole team; the owner filter highlights one rep
  const quota = MONTHLY_QUOTA * P
  const reps = OWNERS.map((o) => {
    const list = wonInPeriod(deals.filter((d) => d.owner === o))
    const value = sum(list.map((d) => d.value))
    return { key: o, value, deals: list.length, attainment: Math.round((value / quota) * 100) }
  }).sort((a, b) => b.value - a.value)

  const open = mine.filter(isOpen)
  const pipelineValue = sum(open.map((d) => d.value))
  const weighted = sum(open.map((d) => (d.value * stageOf(d.stage).prob) / 100))

  const recent = [...mine].sort((a, b) => Math.max(b.created, b.closed ?? -1e9) - Math.max(a.created, a.closed ?? -1e9)).slice(0, 6)

  // activity per weekday, scaled to the period and the share of the team
  const scale = (P / 12) * (owner === 'all' ? 1 : 0.11 + (OWNERS.indexOf(owner) % 3) * 0.02)
  const activity = Object.fromEntries(Object.entries(WEEKDAY_BASE).map(([k, row]) => [k, row.map((v) => Math.round(v * scale * 4))]))

  const nps = NPS_BY_PERIOD[P] ?? NPS_BY_PERIOD[12]

  return {
    labels,
    revenue,
    target,
    won,
    lost,
    created,
    totalRevenue,
    totalTarget: sum(target),
    kpis,
    funnel,
    sources,
    regions,
    reps,
    quota,
    pipelineValue,
    weighted,
    openCount: open.length,
    recent,
    activity,
    nps: { ...nps, score: nps.promoters - nps.detractors },
  }
}

/** The three hero figures at the top of the dashboard (always the last 12 months vs the 12 before). */
export function heroStats(deals) {
  const inYear = (d, from, to) => d.stage === 'won' && bucketOf(d.closed) >= from && bucketOf(d.closed) < to
  const rev = sum(deals.filter((d) => inYear(d, 0, 12)).map((d) => d.value))
  const prevRev = sum(deals.filter((d) => inYear(d, 12, 24)).map((d) => d.value))
  const clients = new Set(deals.filter((d) => inYear(d, 0, 12)).map((d) => d.company)).size
  const prevClients = new Set(deals.filter((d) => inYear(d, 12, 24)).map((d) => d.company)).size
  const open = deals.filter(isOpen).length
  const recentNew = deals.filter((d) => bucketOf(d.created) === 0).length
  const prevNew = deals.filter((d) => bucketOf(d.created) === 1).length
  return [
    { id: 'revenue', label: 'Revenue · 12 months', value: rev, money: true, delta: change(rev, prevRev) },
    { id: 'clients', label: 'Active Clients', value: clients, delta: change(clients, prevClients) },
    { id: 'open', label: 'Open Deals', value: open, delta: change(recentNew, prevNew) },
  ]
}
