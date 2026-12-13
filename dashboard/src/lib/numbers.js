/* Number formatting and axis maths shared by the CRM charts and pages. */
import { CURRENCY_SYMBOL } from './format'

/** 1,284 · 12.9K · 4.2M */
export const compact = (n) => {
  const a = Math.abs(n)
  const trim = (s) => s.replace(/\.0$/, '')
  if (a >= 1e6) return `${trim((n / 1e6).toFixed(a >= 1e7 ? 0 : 1))}M`
  if (a >= 1e4) return `${Math.round(n / 1e3)}K`
  if (a >= 1e3) return `${trim((n / 1e3).toFixed(1))}K`
  return `${Math.round(n)}`
}
export const money = (n) => `${CURRENCY_SYMBOL}${compact(n)}`

/** Rounds the top of an axis up to a clean step: 0 / 50K / 100K / 150K. */
export function niceScale(peak, count = 4) {
  if (!(peak > 0)) return { max: 1, ticks: [0, 1] }
  const raw = peak / count
  const mag = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw)
  const max = Math.ceil(peak / step - 1e-9) * step
  const ticks = []
  for (let v = 0; v <= max + step / 2; v += step) ticks.push(Math.round(v * 1000) / 1000)
  return { max, ticks }
}
