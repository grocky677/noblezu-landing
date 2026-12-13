import { readSubmissions, subscribeIntake } from '@intake'
import { clock } from './data'

function isoFrom(ts) {
  const date = new Date(ts)
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function splitEstimate(estimate) {
  const parts = []
  let labor = 0
  for (const line of estimate?.lines ?? []) {
    if (line.id === 'labor') labor += Number(line.amount) || 0
    else parts.push({ name: line.label, amount: Number(line.amount) || 0 })
  }
  if (parts.length === 0) parts.push({ name: 'Free estimate', amount: Number(estimate?.total) || 0 })
  return { parts, labor }
}

function detailFrom(submission, photo) {
  const frames = photo ? [{ t: 0, title: 'Homeowner upload', image: photo, customer: true }] : []
  const needs = (submission.estimate?.lines ?? []).filter((line) => line.id !== 'labor').map((line) => line.label)
  const steps = submission.scope?.length ? submission.scope : ['Review the homeowner intake and confirm the free estimate.']
  return {
    duration: submission.video?.duration ? Math.round(submission.video.duration) : 0,
    video: null,
    poster: photo,
    frames,
    urgency: null,
    summary: submission.estimate?.note || 'Free estimate pending owner approval.',
    problem: submission.issue,
    spotted: submission.equipment,
    equipment: {
      brand: submission.equipment,
      model: submission.trade,
      location: submission.address,
    },
    needs: needs.length ? needs : ['Shop review'],
    safety: null,
    scope: {
      diagnosis: submission.estimate?.headline || 'Free estimate',
      steps,
      parts: needs.length ? needs : ['None listed'],
      safety: 'Confirm the equipment is safe to approach before any work.',
      duration: 'Set after owner approval',
    },
  }
}

export function mapSubmissions(submissions) {
  const clients = []
  const quotes = []
  const walks = []
  const threads = []
  const details = new Map()

  for (const submission of submissions) {
    const clientId = `c_${submission.id}`
    const created = new Date(submission.createdAt)
    const { parts, labor } = splitEstimate(submission.estimate)
    const photo = submission.photo || submission.video?.thumbnail || null
    const status = submission.status === 'approved' ? 'approved' : 'pending'
    clients.push({
      id: clientId,
      name: submission.name,
      phone: submission.phone,
      email: submission.email,
      address: submission.address,
      trade: submission.trade,
      equipment: [submission.equipment],
      live: true,
    })
    quotes.push({
      id: submission.id,
      clientId,
      trade: submission.trade,
      issue: submission.issue,
      status,
      parts,
      labor,
      note: submission.estimate?.note ?? '',
      live: true,
    })
    walks.push({
      id: `w_${submission.id}`,
      clientId,
      quoteId: submission.id,
      kind: submission.video ? 'video' : 'photo',
      trade: submission.trade,
      equipment: submission.equipment,
      diagnosis: submission.scope?.join(' ') || submission.issue,
      duration: submission.video?.duration ? `${Math.max(1, Math.round(submission.video.duration / 60))} min` : 'Intake',
      date: isoFrom(submission.createdAt),
      time: clock(created),
      status,
      live: true,
    })
    threads.push({
      clientId,
      live: true,
      messages: [
        {
          id: `${submission.id}-them`,
          from: 'them',
          text: submission.issue,
          time: clock(created),
          day: 'Today',
        },
        {
          id: `${submission.id}-est`,
          from: 'jet',
          text: 'Free estimate drafted from the visual intake. It stays held until you approve it.',
          time: clock(created),
          day: 'Today',
        },
      ],
    })
    details.set(submission.id, detailFrom(submission, photo))
  }

  return { clients, quotes, walks, threads, details }
}

export function mergeLiveQuotes(current, incoming) {
  const previous = new Map(current.filter((quote) => quote.live).map((quote) => [quote.id, quote]))
  const live = incoming.map((quote) => {
    const prev = previous.get(quote.id)
    if (!prev) return quote
    return {
      ...quote,
      status: prev.status !== 'pending' ? prev.status : quote.status,
      hold: prev.hold,
      parts: prev.parts,
      labor: prev.labor,
      note: prev.note ?? quote.note,
    }
  })
  return [...live, ...current.filter((quote) => !quote.live)]
}

export function mergeLiveWalks(current, incoming) {
  return [...incoming, ...current.filter((item) => !item.live)]
}

export function mergeLiveThreads(current, incoming) {
  const previous = new Map(current.map((thread) => [thread.clientId, thread]))
  const liveIds = new Set(incoming.map((thread) => thread.clientId))
  const live = incoming.map((thread) => {
    const old = previous.get(thread.clientId)
    if (!old) return thread
    const known = new Set(thread.messages.map((message) => message.id))
    const extras = old.messages.filter((message) => !known.has(message.id) && message.from === 'owner')
    return { ...thread, messages: [...thread.messages, ...extras] }
  })
  return [...live, ...current.filter((thread) => !thread.live && !liveIds.has(thread.clientId))]
}

export function loadLivePack() {
  return mapSubmissions(readSubmissions())
}

export function watchLiveIntake(onPack) {
  return subscribeIntake(() => onPack(mapSubmissions(readSubmissions())))
}
