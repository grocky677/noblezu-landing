import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { clearOwnerSession, readOwnerSession, signOutAndLeave } from '../auth'
import { loginHref } from '../../../src/ownerSession.ts'
import {
  adoptRemoteStatus,
  approveSubmission,
  bindOwnerIntake,
  cancelBooking,
  cleanNarrative,
  clearSubmissions,
  completeSubmission,
  deleteSubmission,
  exportOwnerData,
  fetchRemoteEstimates,
  getSubmissionsSnapshot,
  holdSubmission,
  isRetiredSubmission,
  loadProfile,
  ownerSessionLost,
  money,
  quoteRangeLabel,
  quoteTotal,
  recoverSubmission,
  releaseOwnerIntake,
  reopenSubmission,
  saveProfile,
  subscribeSubmissions,
} from '../../../src/liveIntake.ts'
import OwnerAgent from './OwnerAgent'
import { OwnerBookings } from './OwnerBookings'
import { OwnerAppointments, OwnerEmail, OwnerFollowups, OwnerHours } from './OwnerOffice'
import { calendarSummary, loadCalendar } from './ownerOffice'
import { safeMail, safeTel } from './safeLink'
import './owner.css'

const NAV = [
  { id: 'overview', label: 'Overview' },
  { id: 'reviews', label: 'Reviews & Quotes' },
  { id: 'recordings', label: 'Recordings' },
  { id: 'bookings', label: 'Bookings' },
  { id: 'appointments', label: 'Appointments' },
  { id: 'clients', label: 'Clients' },
  { id: 'messages', label: 'Messages' },
  { id: 'calendar', label: 'Calendar' },
  { id: 'agent', label: 'AI Agent' },
  { id: 'settings', label: 'Settings' },
]

const EMPTY_QUOTES = 'No pending quotes yet — new visual intake submissions from your quote link will appear here automatically.'

const DEFAULT_CHAPTERS = [
  { id: 'arrival', label: 'Arrival', seconds: 0 },
  { id: 'equipment', label: 'Equipment', seconds: 12 },
  { id: 'issue', label: 'Issue', seconds: 28 },
  { id: 'safety', label: 'Safety', seconds: 41 },
]

function hashPath() {
  return window.location.hash.replace(/^#\/?/, '').split('?')[0]
}

function viewFromHash() {
  const id = hashPath()
  if (id === 'settings' || id.startsWith('settings/')) return 'settings'
  return NAV.some((item) => item.id === id) ? id : 'overview'
}

function requestFromHash() {
  const query = window.location.hash.split('?')[1] || ''
  const value = new URLSearchParams(query).get('request') || ''
  return /^[\w.-]{1,80}$/.test(value) ? value : ''
}

function settingsSection() {
  const id = hashPath()
  if (id === 'settings/email' || id === 'settings/hours' || id === 'settings/followups') return id.slice('settings/'.length)
  return 'shop'
}

function parseDate(value) {
  if (!value) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

function sameDay(value, day) {
  const date = parseDate(value)
  if (!date) return false
  return date.getFullYear() === day.getFullYear() && date.getMonth() === day.getMonth() && date.getDate() === day.getDate()
}

function startOfWeek(day) {
  const date = new Date(day)
  date.setHours(0, 0, 0, 0)
  const weekday = date.getDay()
  const mondayOffset = weekday === 0 ? -6 : 1 - weekday
  date.setDate(date.getDate() + mondayOffset)
  return date
}

function addDays(day, count) {
  const date = new Date(day)
  date.setDate(date.getDate() + count)
  return date
}

function timeLabel(value) {
  const date = parseDate(value)
  if (!date) return ''
  return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
}

function whenLabel(value) {
  const date = parseDate(value)
  if (!date) return ''
  return date.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
}

function shopName(profile, submission) {
  return submission?.businessName || profile.businessName || 'Your shop'
}

function isFinished(status) {
  return status === 'completed' || status === 'finished'
}

function statusLabel(status) {
  if (status === 'approved') return 'Approved'
  if (status === 'booked') return 'Booked'
  if (status === 'hold') return 'Needs info'
  if (isFinished(status)) return 'Finished'
  return 'Pending approval'
}

function statusClass(status) {
  if (status === 'approved' || status === 'booked') return status === 'booked' ? 'is-booked' : 'is-approved'
  if (status === 'hold') return 'is-hold'
  if (isFinished(status)) return 'is-finished'
  return 'is-pending'
}

function channelBadge(kind, channel) {
  const status = String(channel?.status || '')
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, ' ')
  if (status === 'not configured') return kind === 'email' ? 'Email not set up' : 'SMS not set up'
  if (status === 'skipped') return 'Skipped'
  if (status === 'failed') return 'Failed'
  const to = String(channel?.to || '').trim()
  const sent = status.includes('sent') || status === 'ok' || status === 'success' || status === 'delivered'
  const missing =
    !to ||
    status.includes('no email') ||
    status.includes('no phone') ||
    status.includes('missing') ||
    status === 'none' ||
    status === 'no'
  if (sent) return kind === 'email' ? 'Email Sent' : 'SMS Sent'
  if (missing) return kind === 'email' ? 'No Email' : 'No Phone'
  return kind === 'email' ? 'Email Ready (Provider Not Configured)' : 'SMS Ready (Provider Not Configured)'
}

function channelClass(label) {
  if (label === 'Failed') return 'is-hold'
  if (label === 'Skipped' || label.endsWith('not set up')) return 'is-neutral'
  if (label.includes('Sent')) return 'is-approved'
  return 'is-pending'
}

function approvalBanner(name, result) {
  const summary = !result
    ? `Quote approved for ${name}. Email and SMS status will appear in Messages when the server confirms delivery.`
    : `Quote approved for ${name}. Email: ${channelBadge('email', result.email)}${result.email?.to ? ` to ${result.email.to}` : ''}. SMS: ${channelBadge('sms', result.sms)}${result.sms?.to ? ` to ${result.sms.to}` : ''}.`
  return `${summary}\nCustomer was emailed a booking link.`
}

function holdBanner(name, email, result) {
  const address = String(result?.email?.to || email || '').trim()
  const status = String(result?.email?.status || '')
    .trim()
    .toLowerCase()
  if (!address || status === 'skipped') {
    return `Marked Needs More Info for ${name}. No homeowner email is on file, so the inspection booking invite was not sent. Add an email and try again.`
  }
  if (status === 'sent') {
    return `Marked Needs More Info & inspection booking email sent to ${address}.`
  }
  if (status === 'not_configured' || status === 'failed') {
    return `Marked Needs More Info for ${name}. The inspection booking email could not be sent${address ? ` to ${address}` : ''}.`
  }
  return `Marked Needs More Info for ${name}. Inspection booking email status will appear in Messages when the server confirms delivery.`
}

const BOOKING_WINDOWS = {
  morning: { label: 'Morning', hours: '8–12' },
  afternoon: { label: 'Afternoon', hours: '12–4' },
  evening: { label: 'Evening', hours: '4–7' },
}

function parseBookingDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || '').trim())
  if (!match) return null
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  return Number.isNaN(date.getTime()) ? null : date
}

function startOfDay(day) {
  const date = new Date(day)
  date.setHours(0, 0, 0, 0)
  return date
}

function bookingDayLabel(value) {
  const date = parseBookingDate(value)
  if (!date) return ''
  return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
}

function windowDetail(windowId) {
  const window = BOOKING_WINDOWS[windowId]
  if (!window) return ''
  return `${window.label} · ${window.hours}`
}

function bookingBadge(submission) {
  const booking = submission?.booking
  if (booking?.status === 'requested') return { kind: 'awaiting', text: 'Needs approval' }
  if (booking?.status === 'proposed') return { kind: 'awaiting', text: 'Waiting on customer' }
  const booked = booking?.status === 'booked' && booking.date && parseBookingDate(booking.date)
  if (booked) {
    const day = bookingDayLabel(booking.date)
    const label = BOOKING_WINDOWS[booking.window]?.label
    return { kind: 'booked', text: label ? `Booked: ${day} · ${label}` : `Booked: ${day}` }
  }
  if (submission?.status === 'approved') return { kind: 'awaiting', text: 'Awaiting customer booking' }
  return null
}

function isUpcomingBooking(item, today = new Date()) {
  const booking = item?.booking
  if (!booking || booking.status !== 'booked' || isFinished(item.status)) return false
  const date = parseBookingDate(booking.date)
  if (!date) return true
  return date >= startOfDay(today)
}

function compareBookings(a, b, direction) {
  const aTime = parseBookingDate(a.booking?.date)?.getTime()
  const bTime = parseBookingDate(b.booking?.date)?.getTime()
  if (aTime == null && bTime == null) return 0
  if (aTime == null) return 1
  if (bTime == null) return -1
  if (aTime !== bTime) return direction * (aTime - bTime)
  const order = { morning: 0, afternoon: 1, evening: 2 }
  return direction * ((order[a.booking?.window] ?? 3) - (order[b.booking?.window] ?? 3))
}

function extensionForMime(mime) {
  const text = String(mime || '').toLowerCase()
  if (text.includes('webm')) return 'webm'
  if (text.includes('quicktime')) return 'mov'
  if (text.includes('ogg')) return 'ogg'
  if (text.includes('m4v')) return 'm4v'
  if (text.includes('mp4') || text.includes('mpeg')) return 'mp4'
  return ''
}

function extensionForUrl(url) {
  const match = String(url || '').match(/\.([a-z0-9]{2,5})(?:\?|#|$)/i)
  const ext = match ? match[1].toLowerCase() : ''
  if (ext === 'webm' || ext === 'mp4' || ext === 'mov' || ext === 'm4v' || ext === 'ogg') return ext
  return ''
}

function recordingExtension(submission) {
  return extensionForMime(submission?.videoContentType) || extensionForUrl(videoSource(submission)) || 'mp4'
}

function fileSlug(value) {
  const slug = String(value || 'job')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  return slug || 'job'
}

function downloadText(filename, text) {
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

function jobBrief(submission, profile) {
  const overview = submission.overview
  const lines = (submission.lines || []).map((line) => `- ${line.label}: ${money(line.price)}${line.detail ? ` (${line.detail})` : ''}`)
  return [
    'Job brief',
    `Customer: ${submission.name}`,
    `Business: ${submission.businessName || profile?.businessName || ''}`,
    `Phone: ${submission.phone || ''}`,
    `Email: ${submission.email || ''}`,
    `Address: ${submission.address || ''}`,
    `Equipment: ${submission.equipment || ''}`,
    `Trade: ${submission.trade || ''}`,
    `Status: ${statusLabel(submission.status)}`,
    `Submitted: ${whenLabel(submission.createdAt)}`,
    submission.completedAt ? `Completed: ${whenLabel(submission.completedAt)}` : '',
    `Amount: ${quoteRangeLabel(submission)}`,
    '',
    'Overview',
    overview?.headline || leadSummary(submission),
    overview?.problemSummary || '',
    ...(overview?.affectedAreas?.length ? [`Affected areas: ${overview.affectedAreas.join(', ')}`] : []),
    ...(overview?.keyFindings?.length ? ['Key findings:', ...overview.keyFindings.map((finding) => `- ${finding}`)] : []),
    overview?.recommendedAction ? `Recommended next step: ${overview.recommendedAction}` : '',
    '',
    'Scope',
    ...(submission.scope?.length ? submission.scope.map((step, index) => `${index + 1}. ${step}`) : ['No scope notes saved.']),
    '',
    'Estimate',
    ...(lines.length ? lines : ['No line items saved.']),
    `Total: ${quoteRangeLabel(submission)}`,
    submission.note ? `Note: ${submission.note}` : '',
  ]
    .filter((line) => line !== '')
    .join('\n')
}

function matchesQuery(submission, query) {
  const needle = query.trim().toLowerCase()
  if (!needle) return true
  const haystack = [submission.name, submission.equipment, submission.issue, submission.trade, submission.overview?.headline, submission.summary]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()
  return haystack.includes(needle)
}

function activityOf(item) {
  return Math.max(
    Date.parse(item?.updatedAt) || 0,
    Date.parse(item?.reopenedAt) || 0,
    Date.parse(item?.completedAt) || 0,
    Date.parse(item?.approvedAt) || 0,
    Date.parse(item?.booking?.bookedAt) || 0,
  )
}

function mergeNotifications(left, right) {
  const list = []
  const seen = new Set()
  for (const item of [...(left || []), ...(right || [])]) {
    if (!item) continue
    const key = item.id || `${item.at}|${item.event}|${item.message}|${item.email?.to}|${item.sms?.to}`
    if (seen.has(key)) continue
    seen.add(key)
    list.push(item)
  }
  return list.sort((a, b) => (Date.parse(b.at) || 0) - (Date.parse(a.at) || 0))
}

function mergeLead(localItem, remoteItem) {
  let primary = activityOf(remoteItem) > activityOf(localItem) ? remoteItem : localItem
  if (remoteItem.status === 'completed' && localItem.status !== 'completed' && activityOf(remoteItem) >= activityOf(localItem)) {
    primary = remoteItem
  }
  if (localItem.status === 'completed' && remoteItem.status !== 'completed' && activityOf(localItem) >= activityOf(remoteItem)) {
    primary = localItem
  }
  const secondary = primary === localItem ? remoteItem : localItem
  const notifications = mergeNotifications(localItem.notifications, remoteItem.notifications)
  const booking = primary.booking || secondary.booking
  const videoContentType = primary.videoContentType || secondary.videoContentType
  return {
    ...secondary,
    ...primary,
    media: primary.media && primary.media.kind !== 'none' ? primary.media : secondary.media,
    videoUrl: primary.videoUrl || secondary.videoUrl,
    recordingUrl: primary.recordingUrl || secondary.recordingUrl,
    ...(videoContentType ? { videoContentType } : {}),
    ...(booking ? { booking } : {}),
    photos: primary.photos?.length ? primary.photos : secondary.photos,
    frames: primary.frames?.length ? primary.frames : secondary.frames,
    chapters: primary.chapters?.length ? primary.chapters : secondary.chapters,
    overview: primary.overview || secondary.overview,
    lines: primary.lines?.length ? primary.lines : secondary.lines,
    scope: primary.scope?.length ? primary.scope : secondary.scope,
    ...(notifications.length ? { notifications } : {}),
  }
}

function leadSummary(submission) {
  const headline = submission.overview?.headline
  if (typeof headline === 'string' && headline.trim()) return headline.trim()
  return cleanNarrative(submission.summary || submission.issue)
}

function clock(seconds) {
  const total = Math.max(0, Math.round(Number(seconds) || 0))
  const minutes = Math.floor(total / 60)
  const remain = total % 60
  return `${minutes}:${String(remain).padStart(2, '0')}`
}

function readStamp(value) {
  if (typeof value === 'number' && Number.isFinite(value) && value >= 0) return value
  if (typeof value !== 'string') return null
  const text = value.trim()
  if (/^\d+(\.\d+)?$/.test(text)) return Number(text)
  const parts = text.split(':')
  if (parts.length < 2 || parts.length > 3) return null
  const nums = parts.map((part) => Number(part))
  if (nums.some((num) => !Number.isFinite(num) || num < 0)) return null
  if (parts.length === 2) return nums[0] * 60 + nums[1]
  return nums[0] * 3600 + nums[1] * 60 + nums[2]
}

function photoSrc(value) {
  if (typeof value !== 'string') return ''
  const trimmed = value.trim()
  if (trimmed.startsWith('data:image/')) return trimmed
  if (/^https:\/\//i.test(trimmed) && !/\.(mp4|webm|mov|m4v|ogg)(\?|#|$)/i.test(trimmed)) return trimmed
  return ''
}

function videoSource(estimate) {
  const media = estimate?.media
  const nested = media && typeof media.videoUrl === 'string' ? media.videoUrl : ''
  const candidates = [estimate?.videoUrl, nested, estimate?.recordingUrl]
  for (const candidate of candidates) {
    if (typeof candidate === 'string' && /^https:\/\//i.test(candidate.trim())) return candidate.trim()
  }
  return ''
}

function asChapter(entry, index) {
  if (typeof entry === 'string') {
    const label = entry.trim()
    if (!label) return null
    const known = DEFAULT_CHAPTERS.find((item) => item.label.toLowerCase() === label.toLowerCase())
    return { id: `chapter-${index}`, label, seconds: known ? known.seconds : 0 }
  }
  if (!entry || typeof entry !== 'object') return null
  const label = [entry.label, entry.title, entry.name].find((value) => typeof value === 'string' && value.trim()) || ''
  const seconds = readStamp(entry.timestampSec ?? entry.seconds ?? entry.t ?? entry.time ?? entry.start)
  const known = DEFAULT_CHAPTERS.find((item) => item.label.toLowerCase() === label.trim().toLowerCase())
  if (!label.trim() && seconds == null) return null
  return {
    id: typeof entry.id === 'string' && entry.id.trim() ? entry.id.trim() : `chapter-${index}`,
    label: label.trim() || known?.label || `Chapter ${index + 1}`,
    seconds: seconds ?? known?.seconds ?? 0,
  }
}

function chaptersFor(estimate, hasVideo) {
  if (!hasVideo) return []
  const nested = estimate?.media && Array.isArray(estimate.media.chapters) ? estimate.media.chapters : null
  const own = Array.isArray(estimate?.chapters) && estimate.chapters.length ? estimate.chapters : null
  const raw = own || (nested && nested.length ? nested : null)
  if (!raw) return DEFAULT_CHAPTERS
  const chapters = raw.map((entry, index) => asChapter(entry, index)).filter(Boolean)
  return chapters.length ? chapters : DEFAULT_CHAPTERS
}

function asPhoto(entry) {
  if (typeof entry === 'string') {
    const url = photoSrc(entry)
    return url ? { url, label: 'Captured photo', timestampSec: null } : null
  }
  if (!entry || typeof entry !== 'object') return null
  const type = typeof entry.type === 'string' ? entry.type.toLowerCase() : ''
  if (type.includes('video') || type.includes('recording')) return null
  const url = photoSrc(entry.url) || photoSrc(entry.dataUrl) || photoSrc(entry.src) || photoSrc(entry.image)
  if (!url) return null
  const label = [entry.label, entry.title, entry.name, entry.caption].find((value) => typeof value === 'string' && value.trim())
  return {
    url,
    label: label ? label.trim() : 'Captured photo',
    timestampSec: readStamp(entry.timestampSec ?? entry.seconds ?? entry.t ?? entry.time ?? entry.timestamp),
  }
}

function photosFor(estimate) {
  const nested = estimate?.media && Array.isArray(estimate.media.photos) ? estimate.media.photos : null
  const frames = Array.isArray(estimate?.frames) ? estimate.frames : null
  const own = Array.isArray(estimate?.photos) && estimate.photos.length ? estimate.photos : null
  const raw = own || (nested && nested.length ? nested : null) || (frames && frames.length ? frames : null) || []
  const photos = []
  const seen = new Set()
  for (const entry of raw) {
    const photo = asPhoto(entry)
    if (!photo || seen.has(photo.url)) continue
    seen.add(photo.url)
    photos.push(photo)
  }
  if (photos.length) return photos
  const media = estimate?.media
  if (media?.kind === 'photo' && photoSrc(media.dataUrl)) {
    return [{ url: media.dataUrl, label: media.name || 'Customer photo', timestampSec: null }]
  }
  if (media?.kind === 'video' && typeof media.thumbnailDataUrl === 'string' && media.thumbnailDataUrl.startsWith('data:image/')) {
    return [{ url: media.thumbnailDataUrl, label: 'Captured frame', timestampSec: null }]
  }
  return photos
}

function mergeIntake(local, remote) {
  const byId = new Map()
  for (const item of remote) byId.set(item.id, item)
  for (const item of local) {
    const remoteItem = byId.get(item.id)
    byId.set(item.id, remoteItem ? mergeLead(item, remoteItem) : item)
  }
  return [...byId.values()].sort((a, b) => (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0))
}

export default function OwnerApp() {
  const localSubmissions = useSyncExternalStore(subscribeSubmissions, getSubmissionsSnapshot, getSubmissionsSnapshot)
  const [remoteActive, setRemoteActive] = useState([])
  const [remoteDeleted, setRemoteDeleted] = useState([])
  const [session, setSession] = useState(() => readOwnerSession())
  const [view, setView] = useState(viewFromHash)
  const [openId, setOpenId] = useState(null)
  const [banner, setBanner] = useState('')
  const [profile, setProfile] = useState(loadProfile)
  const [recordingsFilter, setRecordingsFilter] = useState('all')
  const [recordingFocus, setRecordingFocus] = useState('')
  const [confirm, setConfirm] = useState(null)
  const [confirmBusy, setConfirmBusy] = useState(false)
  const [leadView, setLeadView] = useState('active')
  const [deletedError, setDeletedError] = useState('')
  const [requestId, setRequestId] = useState(requestFromHash)
  const [requestedCount, setRequestedCount] = useState(0)
  const [toast, setToast] = useState('')
  const [toastKey, setToastKey] = useState(0)
  const requestedSeen = useRef(null)
  const [includeLeads, setIncludeLeads] = useState(true)
  const [includeRecordings, setIncludeRecordings] = useState(true)
  const [includeDeleted, setIncludeDeleted] = useState(false)
  const [exportBusy, setExportBusy] = useState(false)
  const [exportError, setExportError] = useState('')
  const [statusMessage, setStatusMessage] = useState('')
  const activeTabRef = useRef(null)
  const deletedTabRef = useRef(null)
  const sessionKey = `${session?.token || ''}|${session?.ownerId || ''}`
  const seenSessionRef = useRef(sessionKey)
  const [seenSession, setSeenSession] = useState(sessionKey)
  if (seenSession !== sessionKey) {
    setSeenSession(sessionKey)
    setRemoteActive([])
    setRemoteDeleted([])
    setOpenId(null)
    setDeletedError('')
    setExportError('')
    setIncludeLeads(true)
    setIncludeRecordings(true)
    setIncludeDeleted(false)
    setLeadView('active')
    setRequestedCount(0)
    setToast('')
  }
  const ownerId = session?.ownerId || ''
  const activeSubmissions = useMemo(
    () => mergeIntake(localSubmissions.filter((item) => !isRetiredSubmission(item)), remoteActive.filter((item) => !isRetiredSubmission(item))),
    [localSubmissions, remoteActive],
  )
  const deletedSubmissions = useMemo(
    () => mergeIntake(localSubmissions.filter((item) => isRetiredSubmission(item)), remoteDeleted.filter((item) => isRetiredSubmission(item))),
    [localSubmissions, remoteDeleted],
  )
  const submissions = activeSubmissions

  useEffect(() => {
    document.documentElement.dataset.theme = 'dark'
    document.documentElement.dataset.design = 'jet'
  }, [])

  useEffect(() => {
    const onHash = () => {
      setView(viewFromHash())
      setRequestId(requestFromHash())
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => {
    if (!toast) return undefined
    const timer = window.setTimeout(() => setToast(''), 6000)
    return () => window.clearTimeout(timer)
  }, [toast, toastKey])

  useEffect(() => {
    if (seenSessionRef.current === sessionKey) return
    seenSessionRef.current = sessionKey
    requestedSeen.current = null
  }, [sessionKey])

  useEffect(() => {
    bindOwnerIntake(session)
  }, [session])

  useEffect(() => {
    let stopped = false
    let timer = 0
    const pull = () => {
      if (stopped || document.visibilityState === 'hidden') return
      Promise.all([fetchRemoteEstimates('active'), fetchRemoteEstimates('deleted')]).then(([active, deleted]) => {
        if (stopped) return
        if (ownerSessionLost()) {
          // Session expired: stop the 5s refresh and go to sign-in once, no retry loop.
          stopped = true
          window.clearTimeout(timer)
          clearOwnerSession()
          window.location.replace(loginHref())
          return
        }
        if (active) setRemoteActive(active.filter((item) => !isRetiredSubmission(item)))
        if (deleted) setRemoteDeleted(deleted.filter((item) => isRetiredSubmission(item)))
      })
    }
    const tick = () => {
      if (stopped) return
      pull()
      timer = window.setTimeout(tick, 5000)
    }
    pull()
    timer = window.setTimeout(tick, 5000)
    const onFocus = () => pull()
    const onVisible = () => {
      if (document.visibilityState === 'visible') pull()
    }
    window.addEventListener('focus', onFocus)
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      stopped = true
      window.clearTimeout(timer)
      window.removeEventListener('focus', onFocus)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])

  const pending = submissions.filter((item) => item.status === 'pending')
  const approved = submissions.filter((item) => item.status === 'approved' || item.status === 'booked')
  const noteRequested = useCallback((summary) => {
    const next = Math.max(0, Number(summary?.requested) || 0)
    setRequestedCount(next)
    if (requestedSeen.current != null && next > requestedSeen.current) {
      setToast('New booking request')
      setToastKey((key) => key + 1)
    }
    requestedSeen.current = next
  }, [])

  useEffect(() => {
    if (view === 'bookings' || view === 'calendar') return undefined
    let stopped = false
    const pull = () => {
      loadCalendar().then((result) => {
        if (stopped || !result.ok) return
        noteRequested(calendarSummary(result.body))
      })
    }
    pull()
    const timer = window.setInterval(pull, 60000)
    const onFocus = () => pull()
    window.addEventListener('focus', onFocus)
    return () => {
      stopped = true
      window.clearInterval(timer)
      window.removeEventListener('focus', onFocus)
    }
  }, [view, noteRequested])

  const open = [...submissions, ...deletedSubmissions].find((item) => item.id === openId) ?? null
  const titles = {
    overview: 'Overview',
    reviews: 'Reviews & Quotes',
    recordings: 'Recordings',
    bookings: 'Bookings',
    appointments: 'Appointments',
    clients: 'Clients',
    messages: 'Messages',
    calendar: 'Calendar',
    agent: 'AI Agent',
    settings: 'Settings',
  }
  const dashboardSnapshot = useMemo(
    () => ({
      totalLeads: submissions.length,
      pendingCount: pending.length,
      approvedCount: approved.length,
      completedCount: submissions.filter((item) => isFinished(item.status)).length,
      totalQuotedValue: submissions.reduce((sum, item) => sum + quoteTotal(item), 0),
      leads: submissions.slice(0, 40).map((item) => ({
        id: item.id,
        customerName: item.name,
        equipment: item.equipment,
        trade: item.trade,
        status: item.status,
        issue: leadSummary(item).slice(0, 280),
        total: quoteTotal(item),
        createdAt: item.createdAt,
        completedAt: item.completedAt || null,
      })),
    }),
    [submissions, pending.length, approved.length],
  )

  const finishLead = (submission) => {
    const saved = completeSubmission(submission.id, submission)
    if (!saved) return
    setOpenId(null)
    setRecordingsFilter('finished')
    setBanner(`${saved.name} is marked finished. The job and its saved files are in Recordings.`)
    go('recordings')
  }

  const reopenLead = (submission) => {
    const saved = reopenSubmission(submission.id, submission)
    if (!saved) return
    setBanner(`${saved.name} moved back to ${statusLabel(saved.status)}.`)
  }

  const refreshRemote = async () => {
    const [active, deleted] = await Promise.all([fetchRemoteEstimates('active'), fetchRemoteEstimates('deleted')])
    if (active) setRemoteActive(active.filter((item) => !isRetiredSubmission(item)))
    if (deleted) setRemoteDeleted(deleted.filter((item) => isRetiredSubmission(item)))
    return active
  }

  const deleteLead = async (submission) => {
    const ok = await deleteSubmission(submission.id, submission)
    if (!ok) {
      setBanner(`Could not move the lead for ${submission.name} to Deleted. Try again.`)
      setStatusMessage(`Could not move the lead for ${submission.name} to Deleted.`)
      return false
    }
    setRemoteActive((current) => current.filter((item) => item.id !== submission.id))
    setOpenId(null)
    setLeadView('deleted')
    setDeletedError('')
    const note = `${submission.name} moved to Deleted. You can recover it any time.`
    setBanner(note)
    setStatusMessage(note)
    go('reviews')
    window.setTimeout(() => deletedTabRef.current?.focus(), 0)
    await refreshRemote()
    return true
  }

  const recoverLead = async (submission) => {
    const result = await recoverSubmission(submission.id, submission)
    if (!result.ok) {
      setDeletedError(result.message)
      setStatusMessage(result.message)
      return false
    }
    setDeletedError('')
    setRemoteDeleted((current) => current.filter((item) => item.id !== submission.id))
    setLeadView('active')
    const note = `${submission.name} is back in Active.`
    setBanner(note)
    setStatusMessage(note)
    window.setTimeout(() => activeTabRef.current?.focus(), 0)
    await refreshRemote()
    return true
  }

  const downloadExport = async (format) => {
    if (exportBusy) return
    setExportBusy(true)
    setExportError('')
    const result = await exportOwnerData({
      format,
      includeLeads,
      includeRecordings,
      includeDeleted,
    })
    setExportBusy(false)
    if (!result.ok) {
      setExportError(result.message)
      setStatusMessage(result.message)
      return
    }
    const href = URL.createObjectURL(result.blob)
    const link = document.createElement('a')
    link.href = href
    link.download = result.filename
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(href)
    setStatusMessage(`Downloaded ${result.filename}. Recording links expire after about an hour.`)
  }

  const signOut = () => {
    void signOutAndLeave()
    releaseOwnerIntake()
    clearOwnerSession()
    setSession(null)
    setRemoteActive([])
    setRemoteDeleted([])
    setOpenId(null)
    setExportError('')
    setIncludeLeads(true)
    setIncludeRecordings(true)
    setIncludeDeleted(false)
    setLeadView('active')
    setDeletedError('')
    // signOutAndLeave ends the server session first, then goes to /login.
  }

  const cancelLeadBooking = async (submission) => {
    const saved = await cancelBooking(submission.id, submission)
    if (!saved) {
      setBanner(`Could not cancel the booking for ${submission.name}. Try again.`)
      return false
    }
    setRemoteActive((current) => current.map((item) => (item.id === saved.id ? { ...item, ...saved } : item)))
    setBanner(`Booking cancelled for ${saved.name}.`)
    await refreshRemote()
    return true
  }

  const viewRecording = (submission) => {
    setRecordingsFilter('all')
    setRecordingFocus(submission.id)
    go('recordings')
  }

  const askConfirm = (kind, submission) => {
    setConfirmBusy(false)
    setConfirm({ kind, submission })
  }

  const runConfirm = async () => {
    if (!confirm || confirmBusy) return
    setConfirmBusy(true)
    const current = confirm
    let ok
    if (current.kind === 'delete') ok = await deleteLead(current.submission)
    else if (current.kind === 'clear') {
      clearSubmissions()
      setRemoteActive([])
      setOpenId(null)
      setLeadView('deleted')
      const note = 'Active leads moved to Deleted. You can recover them any time.'
      setBanner(note)
      setStatusMessage(note)
      go('reviews')
      window.setTimeout(() => deletedTabRef.current?.focus(), 0)
      ok = true
    } else ok = await cancelLeadBooking(current.submission)
    setConfirmBusy(false)
    if (ok) setConfirm(null)
  }

  const applyAgentActions = async (actions) => {
    const safe = (Array.isArray(actions) ? actions : []).filter(
      (action) => action && (action.estimateId || /status|approve|finish|complete|hold|note/i.test(String(action.type || ''))),
    )
    if (!safe.length) return false
    for (const action of safe) {
      if (typeof action.estimateId === 'string' && typeof action.status === 'string') {
        const current = submissions.find((item) => item.id === action.estimateId)
        adoptRemoteStatus(action.estimateId, action.status, current, typeof action.note === 'string' ? action.note : undefined)
      }
    }
    await refreshRemote()
    return true
  }

  const go = (id) => {
    setView(id)
    const next = `#/${id}`
    if (window.location.hash !== next) {
      window.history.pushState(null, '', next)
      window.dispatchEvent(new Event('hashchange'))
    }
  }

  const updateProfile = (next) => setProfile(saveProfile(next))

  return (
    <div className="od" data-testid="owner-dashboard">
      <aside className="od-side">
        <div className="od-brand">
          <strong>Jet</strong>
          <span>Owner dashboard</span>
        </div>
        <nav className="od-nav" aria-label="Dashboard">
          {NAV.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-current={view === item.id ? 'page' : undefined}
              onClick={() => go(item.id)}
              data-testid={['reviews', 'recordings', 'bookings', 'appointments', 'calendar', 'agent', 'messages'].includes(item.id) ? `nav-${item.id}` : undefined}
            >
              {item.label}
              {item.id === 'reviews' && pending.length > 0 ? (
                <span className="od-count" data-testid="reviews-badge">
                  {pending.length}
                </span>
              ) : null}
              {item.id === 'recordings' ? (
                <span className="od-count" data-testid="recordings-badge">
                  {submissions.length}
                </span>
              ) : null}
              {item.id === 'bookings' && requestedCount > 0 ? (
                <span className="od-count" data-testid="bookings-badge">
                  {requestedCount}
                </span>
              ) : null}
            </button>
          ))}
        </nav>
        <div className="od-side-foot">
          <button type="button" className="od-signout" data-testid="sign-out" onClick={signOut}>
            Sign out
          </button>
        </div>
      </aside>
      <main className="od-main">
        <header className="od-top">
          <div>
            <p className="od-kicker">{view === 'agent' ? 'Private owner advisor' : 'Live intake'}</p>
            <h1>{titles[view]}</h1>
            {view === 'agent' ? (
              <p className="od-advisor-lock" data-testid="agent-privacy">
                Private Owner Advisor · Standalone — not connected to your FaceTime or customer agents
              </p>
            ) : null}
          </div>
          <div className="od-top-side">
            <p className="od-quiet">{profile.businessName || 'No business name yet'}</p>
          </div>
        </header>
        <p className="od-sr" aria-live="polite" data-testid="live-status">
          {statusMessage}
        </p>
        {toast ? (
          <div className="od-toast" role="status" data-testid="booking-toast">
            {toast}
          </div>
        ) : null}
        {banner ? (
          <div className="od-banner" role="status" data-testid="approval-banner">
            {banner.split('\n').map((line) => (
              <p key={line} data-testid={line === 'Customer was emailed a booking link.' ? 'booking-link-note' : undefined}>
                {line}
              </p>
            ))}
          </div>
        ) : null}
        {view === 'overview' ? (
          <Overview submissions={submissions} pending={pending} onReview={setOpenId} />
        ) : null}
        {view === 'reviews' ? (
          <Reviews
            submissions={submissions}
            deleted={deletedSubmissions}
            leadView={leadView}
            onLeadView={setLeadView}
            activeTabRef={activeTabRef}
            deletedTabRef={deletedTabRef}
            deletedError={deletedError}
            onReview={setOpenId}
            onFinish={finishLead}
            onRecover={recoverLead}
          />
        ) : null}
        {view === 'recordings' ? (
          <Recordings
            submissions={submissions}
            profile={profile}
            filter={recordingsFilter}
            onFilter={setRecordingsFilter}
            focusId={recordingFocus}
            onReview={setOpenId}
            onFinish={finishLead}
            onReopen={reopenLead}
            onDelete={(item) => askConfirm('delete', item)}
            onOpenReviews={() => go('reviews')}
          />
        ) : null}
        {view === 'bookings' ? (
          <OwnerBookings
            mode="bookings"
            submissions={submissions}
            requestId={requestId}
            onCounts={noteRequested}
            onFinish={finishLead}
            onViewRecording={viewRecording}
            list={
              <Bookings
                submissions={submissions}
                onFinish={finishLead}
                onCancel={(item) => askConfirm('cancel', item)}
                onViewRecording={viewRecording}
              />
            }
          />
        ) : null}
        {view === 'appointments' ? <OwnerAppointments /> : null}
        {view === 'clients' ? <Clients approved={approved} /> : null}
        {view === 'messages' ? <Messages submissions={submissions} profile={profile} /> : null}
        {view === 'calendar' ? (
          <OwnerBookings
            mode="calendar"
            submissions={submissions}
            onCounts={noteRequested}
            onFinish={finishLead}
            onViewRecording={viewRecording}
          />
        ) : null}
        {view === 'agent' ? (
          <OwnerAgent
            ownerId={ownerId}
            token={session?.token || ''}
            ownerName={profile.ownerName || session?.ownerName || ''}
            businessName={profile.businessName || ''}
            snapshot={dashboardSnapshot}
            onActions={applyAgentActions}
          />
        ) : null}
        {view === 'settings' ? (
          <Settings
            profile={profile}
            onChange={updateProfile}
            onClear={() => askConfirm('clear', null)}
            exportMenu={
              <ExportMenu
                includeLeads={includeLeads}
                includeRecordings={includeRecordings}
                includeDeleted={includeDeleted}
                busy={exportBusy}
                error={exportError}
                onLeads={setIncludeLeads}
                onRecordings={setIncludeRecordings}
                onDeleted={setIncludeDeleted}
                onDownload={downloadExport}
              />
            }
          />
        ) : null}
      </main>
      {open ? (
        <Drawer
          key={open.id}
          submission={open}
          readOnly={isRetiredSubmission(open)}
          onClose={() => setOpenId(null)}
          onApproved={(saved, notificationResult) => {
            setOpenId(null)
            setBanner(approvalBanner(saved.name, notificationResult))
            go('overview')
          }}
          onHeld={(saved, notificationResult) => {
            setOpenId(null)
            setBanner(holdBanner(saved.name, saved.email, notificationResult))
            go('overview')
          }}
          onFinish={() => finishLead(open)}
          onReopen={() => reopenLead(open)}
          onDelete={() => askConfirm('delete', open)}
        />
      ) : null}
      {confirm ? (
        <ConfirmDialog
          title={confirm.kind === 'cancel' ? 'Cancel booking' : 'Move to Deleted'}
          body={
            confirm.kind === 'clear'
              ? 'Move every active lead to Deleted? You can recover them any time.'
              : confirm.kind === 'delete'
                ? `Move ${confirm.submission.name} to Deleted? You can recover it any time.`
                : `Cancel the booking for ${confirm.submission.name}? The visit leaves the upcoming schedule.`
          }
          confirmLabel={confirm.kind === 'cancel' ? 'Cancel booking' : 'Move to Deleted'}
          busy={confirmBusy}
          onConfirm={runConfirm}
          onClose={() => {
            if (!confirmBusy) setConfirm(null)
          }}
        />
      ) : null}
    </div>
  )
}

function BookingBadge({ submission }) {
  const badge = bookingBadge(submission)
  if (!badge) return null
  return (
    <span className={`od-status ${badge.kind === 'booked' ? 'is-booked' : 'is-neutral'}`} data-testid={badge.kind === 'booked' ? 'booking-badge' : 'awaiting-booking'}>
      {badge.text}
    </span>
  )
}

function Bookings({ submissions, onFinish, onCancel, onViewRecording }) {
  const listed = submissions.filter((item) => item.booking && (item.booking.status === 'booked' || item.booking.status === 'cancelled'))
  const upcoming = listed.filter((item) => isUpcomingBooking(item)).sort((a, b) => compareBookings(a, b, 1))
  const past = listed.filter((item) => !isUpcomingBooking(item)).sort((a, b) => compareBookings(a, b, -1))
  return (
    <section className="od-card" data-testid="bookings-view">
      <header>
        <h2>Bookings</h2>
        <span>{upcoming.length === 1 ? '1 upcoming' : `${upcoming.length} upcoming`}</span>
      </header>
      {listed.length === 0 ? (
        <div className="od-empty">
          <p data-testid="bookings-empty">No bookings yet. When a customer picks a time from the quote link, the visit shows up here.</p>
        </div>
      ) : (
        <>
          <BookingGroup title="Upcoming" testId="bookings-upcoming" items={upcoming} empty="No upcoming bookings." onFinish={onFinish} onCancel={onCancel} onViewRecording={onViewRecording} />
          <BookingGroup title="Past" testId="bookings-past" items={past} empty="No past bookings." onFinish={onFinish} onCancel={onCancel} onViewRecording={onViewRecording} />
        </>
      )}
    </section>
  )
}

function BookingGroup({ title, testId, items, empty, onFinish, onCancel, onViewRecording }) {
  return (
    <section className="od-booking-group" data-testid={testId}>
      <h3>{title}</h3>
      {items.length === 0 ? <p className="od-hint">{empty}</p> : null}
      <div className="od-list">
        {items.map((item) => (
          <BookingCard key={item.id} submission={item} onFinish={onFinish} onCancel={onCancel} onViewRecording={onViewRecording} />
        ))}
      </div>
    </section>
  )
}

function BookingCard({ submission, onFinish, onCancel, onViewRecording }) {
  const booking = submission.booking
  const when = [bookingDayLabel(booking?.date), windowDetail(booking?.window)].filter(Boolean).join(' · ')
  const cancelled = booking?.status === 'cancelled'
  return (
    <article className="od-booking" data-testid="booking-card" data-booking-id={submission.id}>
      <div>
        <div className="od-row-top">
          <strong>{submission.name}</strong>
          {cancelled ? <span className="od-status is-neutral">Cancelled</span> : <BookingBadge submission={submission} />}
        </div>
        <p>{leadSummary(submission)}</p>
        {when ? (
          <p className="od-meta" data-testid="booking-when">
            {when}
          </p>
        ) : null}
        {booking?.notes ? (
          <p className="od-hint" data-testid="booking-notes">
            {booking.notes}
          </p>
        ) : null}
        {submission.phone || submission.email ? (
          <small className="od-meta" data-testid="booking-contact">
            {safeTel(submission.phone) ? <a href={safeTel(submission.phone)}>{submission.phone}</a> : submission.phone || null}
            {submission.phone && submission.email ? ' · ' : null}
            {safeMail(submission.email) ? <a href={safeMail(submission.email)}>{submission.email}</a> : submission.email || null}
          </small>
        ) : null}
      </div>
      <div className="od-row-side">
        <b>{quoteRangeLabel(submission)}</b>
        <span className="od-meta">Approved amount</span>
        {isFinished(submission.status) ? null : (
          <button type="button" className="od-finish" data-testid="mark-finished" onClick={() => onFinish(submission)}>
            Mark as Finished
          </button>
        )}
        {booking?.status === 'booked' ? (
          <button type="button" className="od-hold" data-testid="cancel-booking" onClick={() => onCancel(submission)}>
            Cancel booking
          </button>
        ) : null}
        <button type="button" className="od-review" data-testid="view-recording" onClick={() => onViewRecording(submission)}>
          View recording
        </button>
      </div>
    </article>
  )
}

function useFocusTrap(active) {
  const ref = useRef(null)
  useEffect(() => {
    if (!active) return undefined
    const root = ref.current
    if (!root) return undefined
    const previous = document.activeElement
    const selector = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    const items = () => [...root.querySelectorAll(selector)]
    items()[0]?.focus()
    const onKey = (event) => {
      if (event.key !== 'Tab') return
      const nodes = items()
      if (!nodes.length) return
      const first = nodes[0]
      const last = nodes[nodes.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      if (previous && typeof previous.focus === 'function') previous.focus()
    }
  }, [active])
  return ref
}

function ConfirmDialog({ title, body, confirmLabel, busy, onConfirm, onClose }) {
  const trapRef = useFocusTrap(true)
  useEffect(() => {
    const onKey = (event) => {
      if (event.key !== 'Escape' || busy) return
      event.preventDefault()
      event.stopPropagation()
      onClose()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [busy, onClose])

  return (
    <div className="od-confirm" role="presentation" onClick={() => { if (!busy) onClose() }}>
      <div ref={trapRef} className="od-confirm-card" role="dialog" aria-modal="true" aria-labelledby="confirm-title" data-testid="confirm-dialog" onClick={(event) => event.stopPropagation()}>
        <h2 id="confirm-title">{title}</h2>
        <p>{body}</p>
        <div className="od-confirm-actions">
          <button type="button" className="od-hold" onClick={onClose} disabled={busy}>
            Keep
          </button>
          <button type="button" className="od-delete" data-testid="confirm-action" onClick={onConfirm} disabled={busy} autoFocus>
            {busy ? 'Working…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}

function Kpis({ submissions }) {
  const today = new Date()
  const weekStart = startOfWeek(today)
  const weekEnd = addDays(weekStart, 7)
  const walkthroughs = submissions.filter((item) => sameDay(item.createdAt, today)).length
  const pending = submissions.filter((item) => item.status === 'pending').length
  const booked = submissions.filter((item) => {
    const approvedAt = parseDate(item.approvedAt)
    return (item.status === 'approved' || item.status === 'booked') && approvedAt && approvedAt >= weekStart && approvedAt < weekEnd
  })
  const quoted = submissions.filter((item) => item.status === 'approved' || item.status === 'booked').reduce((sum, item) => sum + quoteTotal(item), 0)
  const cards = [
    ['kpi-walkthroughs', "Today's Walkthroughs", String(walkthroughs)],
    ['kpi-pending', 'Pending Approvals', String(pending)],
    ['kpi-booked', 'Booked This Week', String(booked.length)],
    ['kpi-quoted', 'Quoted Value', money(quoted)],
  ]
  return (
    <section className="od-kpis" aria-label="Shop totals">
      {cards.map(([id, label, value]) => (
        <article key={id} className="od-kpi" data-testid={id}>
          <p>{label}</p>
          <strong>{value}</strong>
        </article>
      ))}
    </section>
  )
}

function Overview({ submissions, pending, onReview }) {
  const todayJobs = submissions.filter((item) => item.status === 'approved' && sameDay(item.scheduledFor, new Date()))
  return (
    <>
      <Kpis submissions={submissions} />
      <div className="od-split">
        <section className="od-card">
          <header>
            <h2>Quotes Waiting for Approval</h2>
          </header>
          {pending.length === 0 ? (
            <div className="od-empty">
              <p data-testid="empty-quotes">
                {submissions.length === 0
                  ? EMPTY_QUOTES
                  : 'No quotes waiting for approval. New visual intake submissions from your quote link will appear here automatically.'}
              </p>
            </div>
          ) : (
            <div className="od-stack">
              {pending.map((item) => (
                <Lead key={item.id} submission={item} onReview={onReview} />
              ))}
            </div>
          )}
        </section>
        <section className="od-card">
          <header>
            <h2>Today's Schedule</h2>
          </header>
          {todayJobs.length === 0 ? (
            <div className="od-empty">
              <p>Nothing booked today. Approved visits show up here after you send the official quote.</p>
            </div>
          ) : (
            <div className="od-stack">
              {todayJobs.map((item) => (
                <article key={item.id} className="od-job" data-testid="today-job">
                  <span>{timeLabel(item.scheduledFor)}</span>
                  <strong>{item.name}</strong>
                  <small>
                    {item.trade} · {item.equipment}
                  </small>
                  <p>{item.address}</p>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  )
}

function Lead({ submission, onReview }) {
  return (
    <article className="od-lead">
      <div>
        <div className="od-lead-top">
          <strong>{submission.name}</strong>
          <span className="od-pill">{submission.trade}</span>
        </div>
        <p>{leadSummary(submission)}</p>
        <small className="od-meta">
          {submission.address} · {submission.phone}
        </small>
      </div>
      <div className="od-lead-side">
        <b>{quoteRangeLabel(submission)}</b>
        <span className="od-meta">Free estimate</span>
        <button type="button" className="od-review" data-testid="review-watch" onClick={() => onReview(submission.id)}>
          Review & Watch →
        </button>
      </div>
    </article>
  )
}

function ExportMenu({ includeLeads, includeRecordings, includeDeleted, busy, error, onLeads, onRecordings, onDeleted, onDownload }) {
  return (
    <div className="od-export" data-testid="export-menu">
      <p className="od-label">Export</p>
      <div className="od-export-options">
        <label>
          <input type="checkbox" checked={includeLeads} data-testid="export-leads" onChange={(event) => onLeads(event.target.checked)} />
          Leads
        </label>
        <label>
          <input
            type="checkbox"
            checked={includeRecordings}
            data-testid="export-recordings"
            onChange={(event) => onRecordings(event.target.checked)}
          />
          Recording links
        </label>
        <label>
          <input type="checkbox" checked={includeDeleted} data-testid="export-deleted" onChange={(event) => onDeleted(event.target.checked)} />
          Include deleted
        </label>
      </div>
      <div className="od-export-actions">
        <button type="button" className="od-review" data-testid="export-csv" disabled={busy} onClick={() => onDownload('csv')}>
          {busy ? 'Preparing…' : 'Download CSV'}
        </button>
        <button type="button" className="od-hold" data-testid="export-json" disabled={busy} onClick={() => onDownload('json')}>
          {busy ? 'Preparing…' : 'Download JSON'}
        </button>
      </div>
      <p className="od-hint">Recording links expire after about an hour. Export again for fresh links.</p>
      {error ? (
        <p className="od-error" role="alert" data-testid="export-error">
          {error}
        </p>
      ) : null}
    </div>
  )
}

function Reviews({ submissions, deleted, leadView, onLeadView, activeTabRef, deletedTabRef, deletedError, onReview, onFinish, onRecover }) {
  const active = submissions.filter((item) => !isFinished(item.status))
  const onTabKey = (event) => {
    const order = ['active', 'deleted']
    const index = order.indexOf(leadView)
    let next
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (index + 1) % order.length
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (index - 1 + order.length) % order.length
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = order.length - 1
    else return
    event.preventDefault()
    onLeadView(order[next])
    const button = order[next] === 'deleted' ? deletedTabRef.current : activeTabRef.current
    button?.focus()
  }
  return (
    <section className="od-card">
      <header>
        <h2>Reviews & Quotes</h2>
      </header>
      <div className="od-filters" role="tablist" aria-label="Leads" onKeyDown={onTabKey}>
        <button
          ref={activeTabRef}
          type="button"
          role="tab"
          id="leads-tab-active"
          aria-selected={leadView === 'active'}
          aria-controls="leads-panel"
          tabIndex={leadView === 'active' ? 0 : -1}
          data-testid="leads-tab-active"
          onClick={() => onLeadView('active')}
        >
          Active
        </button>
        <button
          ref={deletedTabRef}
          type="button"
          role="tab"
          id="leads-tab-deleted"
          aria-selected={leadView === 'deleted'}
          aria-controls="leads-panel"
          tabIndex={leadView === 'deleted' ? 0 : -1}
          data-testid="leads-tab-deleted"
          onClick={() => onLeadView('deleted')}
        >
          Deleted ({deleted.length})
        </button>
      </div>
      <div role="tabpanel" id="leads-panel" aria-labelledby={leadView === 'deleted' ? 'leads-tab-deleted' : 'leads-tab-active'} data-testid="leads-panel">
        {leadView === 'deleted' ? (
          <>
            {deletedError ? (
              <p className="od-error" role="alert" data-testid="deleted-error">
                {deletedError}
              </p>
            ) : null}
            {deleted.length === 0 ? (
              <div className="od-empty">
                <p data-testid="deleted-empty">Nothing in Deleted.</p>
              </div>
            ) : (
              <div className="od-list">
                {deleted.map((item) => (
                  <article key={item.id} className="od-row" data-testid="deleted-lead">
                    <div>
                      <div className="od-row-top">
                        <strong>{item.name}</strong>
                        <span className="od-pill">{item.trade}</span>
                        {item.archivedAt ? (
                          <span className="od-status is-neutral" data-testid="archived-label">
                            Archived, older than 2 years
                          </span>
                        ) : null}
                      </div>
                      <p>{leadSummary(item)}</p>
                      <small className="od-meta">
                        Created {whenLabel(item.createdAt)}
                        {item.deletedAt ? ` · Deleted ${whenLabel(item.deletedAt)}` : ''}
                        {item.archivedAt ? ` · Archived ${whenLabel(item.archivedAt)}` : ''}
                      </small>
                    </div>
                    <div className="od-row-side">
                      <button type="button" className="od-review" onClick={() => onReview(item.id)}>
                        View
                      </button>
                      <button type="button" className="od-finish" data-testid="recover-lead" onClick={() => onRecover(item)}>
                        Recover
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </>
        ) : active.length === 0 ? (
        <div className="od-empty">
          <p>
            {submissions.length === 0
              ? 'No quotes yet. When a homeowner submits the free quote link, the estimate shows up here for your approval.'
              : 'No open quotes. Finished jobs, with their recordings and files, are in Recordings.'}
          </p>
        </div>
      ) : (
        <div className="od-list">
          {active.map((item) => (
            <article key={item.id} className="od-row">
              <div>
                <div className="od-row-top">
                  <strong>{item.name}</strong>
                  <span className={`od-status ${statusClass(item.status)}`}>{statusLabel(item.status)}</span>
                  <BookingBadge submission={item} />
                </div>
                <p>{leadSummary(item)}</p>
                <small className="od-meta">
                  {item.trade} · {item.equipment} · {whenLabel(item.createdAt)}
                </small>
              </div>
              <div className="od-row-side">
                <b>{quoteRangeLabel(item)}</b>
                {item.status === 'approved' ? <span className="od-meta">Sent {whenLabel(item.approvedAt)}</span> : null}
                <button type="button" className="od-review" data-testid="review-watch" onClick={() => onReview(item.id)}>
                  Review & Watch →
                </button>
                <button type="button" className="od-finish" data-testid="mark-finished" onClick={() => onFinish(item)}>
                  Mark as Finished
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
      </div>
    </section>
  )
}

function SavedFiles({ submission, profile }) {
  const videoUrl = videoSource(submission)
  const photos = useMemo(() => photosFor(submission), [submission])
  const [photo, setPhoto] = useState(null)
  const slug = fileSlug(submission.name)
  const overview = hasOverview(submission.overview) ? submission.overview : null
  return (
    <div className="od-saved" data-testid="saved-files">
      <h3>All Saved Files</h3>
      <section>
        <h4>Call Recording Video</h4>
        {videoUrl ? (
          <>
            <video
              controls
              playsInline
              preload="metadata"
              src={videoUrl}
              poster={photos[0]?.url || undefined}
              data-testid="recording-video"
              aria-label={`Call recording for ${submission.name}`}
            />
            {submission.hasAudio !== false ? (
              <p className="od-audio-badge" data-testid="audio-badge">
                Includes customer + AI voice audio
              </p>
            ) : null}
            <a
              className="od-file-link"
              href={videoUrl}
              download={`${slug}-recording.${recordingExtension(submission)}`}
              target="_blank"
              rel="noreferrer"
              data-testid="download-video"
            >
              Download Video
            </a>
          </>
        ) : (
          <p className="od-hint">No call recording was saved for this job.</p>
        )}
      </section>
      <section>
        <h4>Captured Photos</h4>
        {photos.length ? (
          <div className="od-photo-strip" data-testid="photo-gallery">
            {photos.map((item, index) => (
              <figure key={`${item.url}-${index}`} className="od-photo-file">
                <button type="button" onClick={() => setPhoto(item)} aria-label={`Open ${item.label}`}>
                  <img src={item.url} alt={item.label} />
                </button>
                <figcaption>{item.label}</figcaption>
                <a className="od-file-link" href={item.url} download={`${slug}-photo-${index + 1}`} target="_blank" rel="noreferrer" data-testid="download-photo">
                  Download
                </a>
              </figure>
            ))}
          </div>
        ) : (
          <p className="od-hint">No photos were saved for this job.</p>
        )}
      </section>
      <section data-testid="job-brief">
        <h4>Job Brief & Estimate Summary</h4>
        {overview?.headline ? <p className="od-headline">{overview.headline}</p> : <p>{leadSummary(submission)}</p>}
        {overview?.problemSummary ? <p>{overview.problemSummary}</p> : null}
        {submission.scope?.length ? (
          <ol className="od-brief-scope">
            {submission.scope.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        ) : null}
        <ul className="od-lines">
          {(submission.lines || []).map((line) => (
            <li key={line.id} className="od-line">
              <span>
                {line.label}
                {line.detail ? <small>{line.detail}</small> : null}
              </span>
              <b>{money(line.price)}</b>
            </li>
          ))}
        </ul>
        <p className="od-sent">Estimate range {quoteRangeLabel(submission)}</p>
        <button
          type="button"
          className="od-finish"
          data-testid="download-job-brief"
          onClick={() => downloadText(`${slug}-job-brief.txt`, jobBrief(submission, profile))}
        >
          Download Job Brief
        </button>
      </section>
      {photo ? <PhotoLightbox photo={photo} onClose={() => setPhoto(null)} /> : null}
    </div>
  )
}

function Recordings({ submissions, profile, filter, onFilter, focusId, onReview, onFinish, onReopen, onDelete, onOpenReviews }) {
  const [query, setQuery] = useState('')
  const finished = submissions.filter((item) => isFinished(item.status))
  const pool = filter === 'finished' ? finished : submissions
  const visible = pool.filter((item) => matchesQuery(item, query))

  useEffect(() => {
    if (!focusId) return undefined
    setQuery('')
    return undefined
  }, [focusId])

  useEffect(() => {
    if (!focusId || query) return undefined
    const node = document.querySelector(`[data-recording-id="${CSS.escape(focusId)}"]`)
    if (node) node.scrollIntoView({ block: 'center' })
    return undefined
  }, [focusId, query, visible.length])

  return (
    <section className="od-card" data-testid="recordings-view">
      <header>
        <h2>Recordings</h2>
        <span>{submissions.length === 1 ? '1 saved job' : `${submissions.length} saved jobs`}</span>
      </header>
      <div className="od-filters" role="tablist" aria-label="Recording filters">
        <button type="button" role="tab" aria-selected={filter === 'all'} data-testid="filter-all" onClick={() => onFilter('all')}>
          All Recordings
        </button>
        <button type="button" role="tab" aria-selected={filter === 'finished'} data-testid="filter-finished" onClick={() => onFilter('finished')}>
          Finished Work
          <span className="od-count">{finished.length}</span>
        </button>
      </div>
      <label className="od-search">
        <span className="od-sr">Search recordings</span>
        <input
          value={query}
          data-testid="recordings-search"
          placeholder="Search customer, equipment, or issue"
          onChange={(event) => setQuery(event.target.value)}
        />
      </label>
      {visible.length === 0 ? (
        <div className="od-empty">
          {filter === 'finished' ? (
            <p data-testid="finished-empty">
              No finished jobs yet. Mark an approved job as finished and it moves here with its call recording, photos, and job brief.
            </p>
          ) : (
            <p data-testid="recordings-empty">
              {submissions.length === 0
                ? 'No saved recordings yet. New visual intake submissions from your quote link will appear here with their files.'
                : 'No recordings match that search.'}
            </p>
          )}
          {filter === 'finished' ? (
            <button type="button" className="od-review" data-testid="back-to-reviews" onClick={onOpenReviews}>
              Back to Reviews & Quotes
            </button>
          ) : null}
        </div>
      ) : (
        <div className="od-list">
          {visible.map((item) => (
            <article
              key={item.id}
              className={focusId === item.id ? 'od-recording is-focused' : 'od-recording'}
              data-testid="recording-card"
              data-recording-id={item.id}
            >
              <div className="od-recording-head">
                <div>
                  <div className="od-row-top">
                    <strong>{item.name}</strong>
                    <span className={`od-status ${statusClass(item.status)}`}>{statusLabel(item.status)}</span>
                    <BookingBadge submission={item} />
                  </div>
                  <p>{leadSummary(item)}</p>
                  <small className="od-meta">
                    {item.equipment || item.trade} · {whenLabel(item.completedAt || item.createdAt)} · {quoteRangeLabel(item)}
                  </small>
                </div>
                <div className="od-row-side">
                  <button type="button" className="od-review" data-testid="review-watch" onClick={() => onReview(item.id)}>
                    Open review
                  </button>
                  {isFinished(item.status) ? (
                    <button type="button" className="od-hold" data-testid="reopen-job" onClick={() => onReopen(item)}>
                      Move back
                    </button>
                  ) : (
                    <button type="button" className="od-finish" data-testid="mark-finished" onClick={() => onFinish(item)}>
                      Mark as Finished
                    </button>
                  )}
                  <button type="button" className="od-delete" data-testid="delete-lead" onClick={() => onDelete(item)}>
                    Move to Deleted
                  </button>
                </div>
              </div>
              <SavedFiles submission={item} profile={profile} />
            </article>
          ))}
        </div>
      )}
    </section>
  )
}

function Clients({ approved }) {
  return (
    <section className="od-card">
      <header>
        <h2>Clients</h2>
      </header>
      {approved.length === 0 ? (
        <div className="od-empty">
          <p>No clients yet. Homeowners appear here after you approve their quote.</p>
        </div>
      ) : (
        <div className="od-list">
          {approved.map((item) => (
            <article key={item.id} className="od-row" data-testid="client-row">
              <div>
                <div className="od-row-top">
                  <strong>{item.name}</strong>
                  <span className={`od-status ${statusClass(item.status)}`}>{statusLabel(item.status)}</span>
                  <BookingBadge submission={item} />
                </div>
                <p>{item.address}</p>
                <small className="od-meta">
                  {item.phone} · {item.email}
                </small>
              </div>
              <div className="od-row-side">
                <b>{quoteRangeLabel(item)}</b>
                <span className="od-meta">{item.trade}</span>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}

function NoticeCard({ notice }) {
  const emailLabel = channelBadge('email', notice.email)
  const smsLabel = channelBadge('sms', notice.sms)
  return (
    <article className="od-notice" data-testid="notification-row">
      <div className="od-row-top">
        <strong>{notice.customerName}</strong>
        {notice.type === 'booking_confirmed' ? (
          <span className="od-status is-booked" data-testid="booking-notice-badge">
            Booking
          </span>
        ) : null}
        {notice.type === 'inspection_invite' ? (
          <span className="od-status is-hold" data-testid="inspection-notice-badge">
            Inspection
          </span>
        ) : null}
        <span className="od-meta">{notice.businessName}</span>
      </div>
      <p>
        {notice.event} · {whenLabel(notice.at)}
      </p>
      <div className="od-notice-channels">
        <span>Email {notice.email?.to || 'not on file'}</span>
        <span className={`od-status ${channelClass(emailLabel)}`} data-testid="email-status">
          {emailLabel}
        </span>
        <span>Phone {notice.sms?.to || 'not on file'}</span>
        <span className={`od-status ${channelClass(smsLabel)}`} data-testid="sms-status">
          {smsLabel}
        </span>
      </div>
      {notice.message ? <blockquote>{notice.message}</blockquote> : null}
    </article>
  )
}

function Messages({ submissions, profile }) {
  const notices = submissions
    .flatMap((item) =>
      (item.notifications || []).map((notice) => ({
        ...notice,
        customerName: notice.customerName || item.name,
        businessName: notice.businessName || item.businessName || profile.businessName || 'Your shop',
      })),
    )
    .sort((a, b) => (Date.parse(b.at) || 0) - (Date.parse(a.at) || 0))
  const quoted = submissions.filter((item) => item.approvedAt && (item.status === 'approved' || item.status === 'booked' || isFinished(item.status)))
  return (
    <div className="od-stack">
      <section className="od-card">
        <header>
          <h2>Quote notifications</h2>
        </header>
        {notices.length === 0 && quoted.length === 0 ? (
          <div className="od-empty">
            <p>No messages yet. Approving a quote sends the official estimate and booking link here.</p>
          </div>
        ) : null}
        {notices.length === 0 && quoted.length > 0 ? (
          <div className="od-empty">
            <p>No email or SMS log yet. The next approved quote records delivery status here.</p>
          </div>
        ) : null}
        {notices.length > 0 ? (
          <div className="od-list" data-testid="notification-log">
            {notices.map((notice) => (
              <NoticeCard key={notice.id} notice={notice} />
            ))}
          </div>
        ) : null}
      </section>
      {quoted.length > 0 ? (
        <section className="od-card">
          <header>
            <h2>Official quotes</h2>
          </header>
          <div className="od-list">
            {quoted.map((item) => (
              <article key={item.id} className="od-message" data-testid="message-row">
                <div>
                  <div className="od-row-top">
                    <strong>Official quote · {item.name}</strong>
                    <span className="od-meta">{whenLabel(item.approvedAt)}</span>
                  </div>
                  <p>
                    {shopName(profile, item)} approved the quote for {(item.equipment || item.trade || 'the').toLowerCase()} work at {item.address}.
                  </p>
                  <ul className="od-lines">
                    {item.lines.map((line) => (
                      <li key={line.id} className="od-line">
                        <span>
                          {line.label}
                          <small>{line.detail}</small>
                        </span>
                        <b>{money(line.price)}</b>
                      </li>
                    ))}
                  </ul>
                  <p className="od-sent">
                    Estimate range {quoteRangeLabel(item)}. <a href="/dashboard/#/calendar">Booking link</a> for the visit.
                  </p>
                  {item.note ? <p className="od-hint">{item.note}</p> : null}
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  )
}

function Settings({ profile, onChange, onClear, exportMenu }) {
  const [section, setSection] = useState(settingsSection)
  useEffect(() => {
    const onHash = () => setSection(settingsSection())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  const openSection = (id) => {
    setSection(id)
    const next = id === 'shop' ? '#/settings' : `#/settings/${id}`
    if (window.location.hash !== next) window.history.pushState(null, '', next)
  }
  const set = (key, value) => onChange({ ...profile, [key]: value })
  const tabs = [
    ['shop', 'Shop', 'settings-tab-shop'],
    ['email', 'Email', 'settings-tab-email'],
    ['hours', 'Hours', 'settings-tab-hours'],
    ['followups', 'Follow-ups', 'settings-tab-followups'],
  ]
  return (
    <div className="od-settings">
      <div className="od-filters od-settings-tabs" role="tablist" aria-label="Settings">
        {tabs.map(([id, label, testId]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={section === id}
            data-testid={testId}
            onClick={() => openSection(id)}
          >
            {label}
          </button>
        ))}
      </div>
      {section === 'email' ? <OwnerEmail /> : null}
      {section === 'hours' ? <OwnerHours /> : null}
      {section === 'followups' ? <OwnerFollowups /> : null}
      {section === 'shop' ? (
      <>
      <section>
        <header>
          <h2>Shop profile</h2>
        </header>
        <div className="od-fields">
          <label className="od-field">
            <span>Owner Name</span>
            <input value={profile.ownerName} autoComplete="name" onChange={(event) => set('ownerName', event.target.value)} />
          </label>
          <label className="od-field">
            <span>Business Name</span>
            <input value={profile.businessName} autoComplete="organization" onChange={(event) => set('businessName', event.target.value)} />
          </label>
          <label className="od-field">
            <span>Phone</span>
            <input value={profile.phone} autoComplete="tel" inputMode="tel" onChange={(event) => set('phone', event.target.value)} />
          </label>
          <label className="od-field">
            <span>Email</span>
            <input value={profile.email} autoComplete="email" inputMode="email" onChange={(event) => set('email', event.target.value)} />
          </label>
          <label className="od-field">
            <span>Default Labor Rate</span>
            <input
              value={profile.laborRate}
              inputMode="numeric"
              onChange={(event) => {
                const digits = event.target.value.replace(/[^\d]/g, '').slice(0, 4)
                if (digits === '') return
                set('laborRate', Number(digits))
              }}
            />
          </label>
        </div>
        <p className="od-hint">Saved on this device. New free estimates use this labor rate.</p>
      </section>
      <section data-testid="settings-export">
        <header>
          <h2>Export leads</h2>
        </header>
        {exportMenu}
      </section>
      <section data-testid="settings-links">
        <header>
          <h2>Links</h2>
        </header>
        <p className="od-hint">Share this link with homeowners so they can send a quote request.</p>
        <a className="od-quote-link" href="/quote" target="_blank" rel="noreferrer" data-testid="homeowner-quote-link">
          Homeowner quote link
        </a>
      </section>
      <section>
        <header>
          <h2>Test data</h2>
        </header>
        <p className="od-hint">Move quote-link submissions to Deleted. You can recover them. The shop profile stays. Nothing is erased.</p>
        <button type="button" className="od-clear" data-testid="clear-test-leads" onClick={onClear}>
          Move all leads to Deleted
        </button>
      </section>
      </>
      ) : null}
    </div>
  )
}

function hasOverview(overview) {
  if (!overview || typeof overview !== 'object') return false
  return Boolean(
    overview.headline ||
      overview.problemSummary ||
      overview.recommendedAction ||
      overview.affectedAreas?.length ||
      overview.keyFindings?.length,
  )
}

function OverviewPanel({ submission }) {
  const overview = hasOverview(submission.overview) ? submission.overview : null
  const fallback = cleanNarrative(submission.summary || submission.issue)
  return (
    <>
      {overview ? (
        <section className="od-analysis" data-testid="professional-overview">
          {overview.headline ? <h3 className="od-headline">{overview.headline}</h3> : null}
          {overview.problemSummary ? <p className="od-problem">{overview.problemSummary}</p> : null}
          {overview.affectedAreas?.length ? (
            <div>
              <p className="od-label">Affected Areas</p>
              <div className="od-pills" data-testid="affected-areas">
                {overview.affectedAreas.map((area) => (
                  <span key={area}>{area}</span>
                ))}
              </div>
            </div>
          ) : null}
          {overview.keyFindings?.length ? (
            <div>
              <p className="od-label">Key Findings</p>
              <ul className="od-findings" data-testid="key-findings">
                {overview.keyFindings.map((finding) => (
                  <li key={finding}>{finding}</li>
                ))}
              </ul>
            </div>
          ) : null}
          {overview.recommendedAction ? (
            <div className="od-next" data-testid="recommended-action">
              <p className="od-label">Recommended Next Step</p>
              <p>{overview.recommendedAction}</p>
            </div>
          ) : null}
        </section>
      ) : (
        <section className="od-fallback" data-testid="issue-fallback">
          <p className="od-label">Issue</p>
          <p>{fallback}</p>
        </section>
      )}
      <dl className="od-facts">
        <dt>Homeowner</dt>
        <dd>{submission.name}</dd>
        <dt>Phone</dt>
        <dd>{submission.phone}</dd>
        <dt>Email</dt>
        <dd>{submission.email}</dd>
        <dt>Address</dt>
        <dd>{submission.address}</dd>
        <dt>Trade</dt>
        <dd>{submission.trade}</dd>
        <dt>Equipment</dt>
        <dd>{submission.equipment}</dd>
        <dt>Status</dt>
        <dd>
          <span className={`od-status ${statusClass(submission.status)}`}>{statusLabel(submission.status)}</span>
          <BookingBadge submission={submission} />
        </dd>
      </dl>
    </>
  )
}

function PhotoLightbox({ photo, onClose }) {
  useEffect(() => {
    const onKey = (event) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      event.stopPropagation()
      onClose()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [onClose])

  return (
    <div className="od-lightbox" role="dialog" aria-modal="true" aria-label={photo.label || 'Captured photo'} data-testid="photo-lightbox" onClick={onClose}>
      <div className="od-lightbox-card" onClick={(event) => event.stopPropagation()}>
        <button type="button" className="od-close" onClick={onClose}>
          Close
        </button>
        <img src={photo.url} alt={photo.label || 'Captured photo'} />
        <p>
          <strong>{photo.label || 'Captured photo'}</strong>
          {photo.timestampSec != null ? <span>{clock(photo.timestampSec)}</span> : null}
          <a href={photo.url} download target="_blank" rel="noreferrer">
            Download
          </a>
        </p>
      </div>
    </div>
  )
}

function CallMedia({ submission }) {
  const videoRef = useRef(null)
  const pendingSeek = useRef(null)
  const videoUrl = videoSource(submission)
  const chapters = useMemo(() => chaptersFor(submission, Boolean(videoUrl)), [submission, videoUrl])
  const photos = useMemo(() => photosFor(submission), [submission])
  const [active, setActive] = useState(0)
  const [photo, setPhoto] = useState(null)
  const [failureUrl, setFailureUrl] = useState('')
  const broken = Boolean(videoUrl) && failureUrl === videoUrl
  const poster = photos[0]?.url || ''

  useEffect(() => {
    const video = videoRef.current
    if (!video || !chapters.length) return undefined
    const onTime = () => {
      const now = video.currentTime || 0
      if (pendingSeek.current != null) {
        if (Math.abs(now - pendingSeek.current) > 0.35) return
        pendingSeek.current = null
      }
      let index = 0
      chapters.forEach((chapter, chapterIndex) => {
        if (now + 0.05 >= chapter.seconds) index = chapterIndex
      })
      setActive((current) => (current === index ? current : index))
    }
    video.addEventListener('timeupdate', onTime)
    video.addEventListener('seeked', onTime)
    return () => {
      video.removeEventListener('timeupdate', onTime)
      video.removeEventListener('seeked', onTime)
    }
  }, [chapters, videoUrl])

  const seekChapter = (chapter, index) => {
    setActive(index)
    const video = videoRef.current
    if (!video) return
    const stamp = Number(chapter.seconds) || 0
    pendingSeek.current = stamp
    const play = () => {
      const pending = video.play()
      if (pending && typeof pending.catch === 'function') pending.catch(() => {})
    }
    const apply = () => {
      video.currentTime = stamp
      play()
    }
    if (video.readyState >= 1) {
      apply()
      return
    }
    video.addEventListener('loadedmetadata', apply, { once: true })
    play()
  }

  return (
    <div className="od-call-media" data-testid="call-media">
      {videoUrl ? (
        <div className="od-player">
          {broken ? (
            <div className="od-player-empty" role="status">
              <p>This recording could not be loaded. Refresh the lead and try the video again.</p>
            </div>
          ) : (
            <video
              ref={videoRef}
              controls
              playsInline
              preload="metadata"
              src={videoUrl}
              poster={poster || undefined}
              data-testid="call-video"
              aria-label="Call recording"
              onError={(event) => {
                const mediaError = event.currentTarget.error
                if (!mediaError || mediaError.code === 1) return
                setFailureUrl(videoUrl)
              }}
            />
          )}
          {submission.hasAudio !== false ? (
            <p className="od-audio-badge" data-testid="audio-badge">
              Includes customer + AI voice audio
            </p>
          ) : null}
          <div className="od-timeline" data-testid="keyframe-timeline">
            {chapters.map((chapter, index) => (
              <button
                key={chapter.id}
                type="button"
                data-testid={`chapter-${chapter.id}`}
                aria-current={index === active ? 'true' : undefined}
                onClick={() => seekChapter(chapter, index)}
              >
                <span>{clock(chapter.seconds)}</span>
                <strong>{chapter.label}</strong>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="od-player-empty" data-testid="no-video">
          <p>No video recording was saved for this call.</p>
        </div>
      )}
      {photos.length ? (
        <section className="od-photos" data-testid="photo-gallery">
          <h3>Captured Photos</h3>
          <div className="od-photo-grid">
            {photos.map((item, index) => (
              <button key={`${item.label}-${index}`} type="button" className="od-photo" onClick={() => setPhoto(item)}>
                <img src={item.url} alt={item.label} />
                <span>{item.label}</span>
                {item.timestampSec != null ? <time>{clock(item.timestampSec)}</time> : null}
              </button>
            ))}
          </div>
        </section>
      ) : null}
      {photo ? <PhotoLightbox photo={photo} onClose={() => setPhoto(null)} /> : null}
    </div>
  )
}

function Drawer({ submission, readOnly, onClose, onApproved, onHeld, onFinish, onReopen, onDelete }) {
  const trapRef = useFocusTrap(true)
  const [tab, setTab] = useState('overview')
  const [lines, setLines] = useState(() => submission.lines.map((line) => ({ ...line })))
  const [note, setNote] = useState(submission.note)
  const [quoteLow, setQuoteLow] = useState(() => Number(submission.quoteLow) || quoteTotal(submission) || 0)
  const [quoteHigh, setQuoteHigh] = useState(() => Number(submission.quoteHigh) || Number(submission.quoteLow) || quoteTotal(submission) || 0)

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const tabs = [
    ['overview', 'Overview'],
    ['media', 'Call Media'],
    ['scope', 'Scope of Work'],
    ['estimate', 'Estimate'],
  ]

  return (
    <>
      <button type="button" className="od-scrim" aria-label="Close review" onClick={onClose} />
      <aside ref={trapRef} className="od-drawer" role="dialog" aria-modal="true" aria-labelledby="review-title" data-testid="review-drawer">
        <div className="od-drawer-head">
          <div>
            <p className="od-kicker">Review</p>
            <h2 id="review-title">{submission.name}</h2>
            <BookingBadge submission={submission} />
          </div>
          <div className="od-drawer-actions">
            {readOnly ? (
              <p className="od-hint">This lead is in Deleted. Recover it before editing.</p>
            ) : isFinished(submission.status) ? (
              <button type="button" className="od-hold" data-testid="reopen-job" onClick={onReopen}>
                Move back
              </button>
            ) : (
              <button type="button" className="od-finish" data-testid="mark-finished" onClick={onFinish}>
                Mark as Finished
              </button>
            )}
            {readOnly ? null : (
              <button type="button" className="od-delete" data-testid="delete-lead" onClick={onDelete}>
                Move to Deleted
              </button>
            )}
            <button type="button" className="od-close" onClick={onClose}>
              Close
            </button>
          </div>
        </div>
        <div className="od-tabs" role="tablist" aria-label="Review sections">
          {tabs.map(([id, label]) => (
            <button key={id} type="button" role="tab" aria-selected={tab === id} data-testid={`tab-${id}`} onClick={() => setTab(id)}>
              {label}
            </button>
          ))}
        </div>
        <div className="od-drawer-body" role="tabpanel">
          {tab === 'overview' ? <OverviewPanel submission={submission} /> : null}
          {tab === 'media' ? <CallMedia submission={submission} /> : null}
          {tab === 'scope' ? (
            <div className="od-scope">
              <div>
                <h3>Submitted issue</h3>
                <blockquote>{submission.overview?.problemSummary || cleanNarrative(submission.summary || submission.issue)}</blockquote>
              </div>
              <div>
                <h3>Equipment</h3>
                <p>{submission.equipment}</p>
              </div>
              <div>
                <h3>AI diagnostic scope</h3>
                <ol>
                  {submission.scope.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
              </div>
            </div>
          ) : null}
          {tab === 'estimate' ? (
            <Estimate
              submission={submission}
              lines={lines}
              note={note}
              quoteLow={quoteLow}
              quoteHigh={quoteHigh}
              readOnly={readOnly}
              onLines={setLines}
              onNote={setNote}
              onQuoteLow={setQuoteLow}
              onQuoteHigh={setQuoteHigh}
              onApprove={async () => {
                const result = await approveSubmission(submission.id, lines, note, submission, { quoteLow, quoteHigh })
                if (result?.submission) onApproved(result.submission, result.notificationResult)
              }}
              onHold={async () => {
                const result = await holdSubmission(submission.id, lines, note, submission, { quoteLow, quoteHigh })
                if (result?.submission) onHeld(result.submission, result.notificationResult)
              }}
            />
          ) : null}
        </div>
      </aside>
    </>
  )
}

function Estimate({ submission, lines, note, quoteLow, quoteHigh, readOnly, onLines, onNote, onQuoteLow, onQuoteHigh, onApprove, onHold }) {
  const [sending, setSending] = useState('')
  const locked = readOnly || submission.status === 'approved' || submission.status === 'booked' || isFinished(submission.status)
  const latest = submission.notifications?.[0]
  const rangeLabel = quoteRangeLabel({ lines, quoteLow, quoteHigh })
  return (
    <div data-testid="estimate-panel">
      <p className="od-hint">Free Estimate pending owner approval. Edit the low and high prices or the note, then send the official quote.</p>
      <div className="od-range" data-testid="estimate-range">
        <label>
          <span>Low $</span>
          <input
            data-testid="quote-low"
            aria-label="Low estimate"
            inputMode="numeric"
            value={quoteLow}
            disabled={locked || Boolean(sending)}
            onChange={(event) => {
              const digits = event.target.value.replace(/[^\d]/g, '').slice(0, 6)
              onQuoteLow(digits === '' ? 0 : Number(digits))
            }}
          />
        </label>
        <span className="od-range-sep" aria-hidden="true">—</span>
        <label>
          <span>High $</span>
          <input
            data-testid="quote-high"
            aria-label="High estimate"
            inputMode="numeric"
            value={quoteHigh}
            disabled={locked || Boolean(sending)}
            onChange={(event) => {
              const digits = event.target.value.replace(/[^\d]/g, '').slice(0, 6)
              onQuoteHigh(digits === '' ? 0 : Number(digits))
            }}
          />
        </label>
      </div>
      <p className="od-range-label" data-testid="estimate-range-label">{rangeLabel}</p>
      <div className="od-lines">
        {lines.map((line) => (
          <label key={line.id} className="od-line">
            <span>
              {line.label}
              <small>{line.detail}</small>
            </span>
            <input
              aria-label={`${line.label} price`}
              inputMode="numeric"
              value={line.price}
              disabled={locked || Boolean(sending)}
              onChange={(event) => {
                const digits = event.target.value.replace(/[^\d]/g, '').slice(0, 6)
                const price = digits === '' ? 0 : Number(digits)
                onLines((current) => current.map((item) => (item.id === line.id ? { ...item, price } : item)))
              }}
            />
          </label>
        ))}
      </div>
      <div className="od-total">
        <span>
          Estimate range
          <span>Free Estimate pending owner approval</span>
        </span>
        <b data-testid="drawer-total">{rangeLabel}</b>
      </div>
      <label className="od-note">
        <span className="od-hint">Note</span>
        <textarea value={note} maxLength={800} disabled={locked || Boolean(sending)} onChange={(event) => onNote(event.target.value)} />
      </label>
      {latest ? <NoticeCard notice={{ ...latest, customerName: latest.customerName || submission.name, businessName: latest.businessName || submission.businessName || '' }} /> : null}
      {locked ? (
        <p className="od-sent">
          {readOnly
            ? 'Recover this lead before editing or sending a quote.'
            : isFinished(submission.status)
              ? `Finished ${whenLabel(submission.completedAt || submission.approvedAt)}.`
              : `Approved and sent ${whenLabel(submission.approvedAt)}.`}
        </p>
      ) : (
        <div className="od-actions">
          <button
            type="button"
            className="od-approve"
            data-testid="approve-send"
            disabled={Boolean(sending)}
            onClick={async () => {
              if (sending) return
              setSending('approve')
              try {
                await onApprove()
              } finally {
                setSending('')
              }
            }}
          >
            {sending === 'approve' ? 'Sending approval…' : 'Approve & Send Quote'}
          </button>
          <button
            type="button"
            className="od-hold od-hold-inspect"
            data-testid="hold-needs-info"
            disabled={Boolean(sending)}
            title="Holds this quote and emails the homeowner a link to book an on-site inspection."
            onClick={async () => {
              if (sending) return
              setSending('hold')
              try {
                await onHold()
              } finally {
                setSending('')
              }
            }}
          >
            {sending === 'hold' ? 'Sending inspection invite…' : 'Hold · Needs More Info (Sends Inspection Invite)'}
          </button>
        </div>
      )}
      {!locked ? (
        <p className="od-hint" data-testid="hold-needs-info-hint">
          Holds this quote and emails the homeowner a link to book an on-site inspection.
        </p>
      ) : null}
    </div>
  )
}
