import { TRADES } from './data'

export const PROFILE_KEY = 'jet_owner_profile'

export const PROFILE_DEFAULT = {
  ownerName: 'Jayver',
  businessName: 'Jet HVAC & Trades',
  phone: '(512) 555-0190',
  email: 'desk@jethvac.com',
  trades: [...TRADES],
  laborRate: 165,
}

export function loadProfile() {
  const fallback = () => ({ ...PROFILE_DEFAULT, trades: [...TRADES] })
  try {
    const raw = localStorage.getItem(PROFILE_KEY)
    if (!raw) return fallback()
    const data = JSON.parse(raw)
    const trades = Array.isArray(data.trades) ? TRADES.filter((trade) => data.trades.includes(trade)) : [...TRADES]
    const labor = Number(data.laborRate)
    return {
      ownerName: typeof data.ownerName === 'string' ? data.ownerName : PROFILE_DEFAULT.ownerName,
      businessName: typeof data.businessName === 'string' ? data.businessName : PROFILE_DEFAULT.businessName,
      phone: typeof data.phone === 'string' ? data.phone : PROFILE_DEFAULT.phone,
      email: typeof data.email === 'string' ? data.email : PROFILE_DEFAULT.email,
      trades,
      laborRate: Number.isFinite(labor) && labor >= 0 ? labor : PROFILE_DEFAULT.laborRate,
    }
  } catch {
    return fallback()
  }
}
