import { CURRENCY } from '../config'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export { MONTHS, DAYS }

const two = (n) => String(n).padStart(2, '0')

export const num = (n) => Math.round(n).toLocaleString('en-US')

/** 27 Apr 2025 — the date style the course cards use. */
export const shortDate = (iso) => {
  const d = new Date(iso)
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`
}

export const clock = (d) => {
  const h = d.getHours() % 12 || 12
  return `${two(h)}:${two(d.getMinutes())} ${d.getHours() < 12 ? 'AM' : 'PM'}`
}

export const isoDay = (d) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`

export const mmss = (s) => `${two(Math.floor(s / 60))}:${two(Math.floor(s % 60))}`

export const uid = () => Math.random().toString(36).slice(2, 9)

export const initials = (name) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('')

export const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n))

/** “December 2023” for the date `days` from today. */
export const monthOf = (days = 0) => {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return `${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][d.getMonth()]} ${d.getFullYear()}`
}

/** Whole-unit money in the configured currency (src/config.js), e.g. $18,400. */
const moneyFormat = new Intl.NumberFormat(CURRENCY.locale, { style: 'currency', currency: CURRENCY.code, maximumFractionDigits: 0 })
export const usd = (n) => moneyFormat.format(Math.round(n))
/** The configured currency's symbol, e.g. $ or € or Rs. */
export const CURRENCY_SYMBOL = moneyFormat.formatToParts(0).find((p) => p.type === 'currency')?.value ?? '$'
