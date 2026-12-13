import { createContext, useContext } from 'react'

export const DashContext = createContext(null)

export function useDash() {
  const value = useContext(DashContext)
  if (!value) throw new Error('useDash must be used inside the dashboard')
  return value
}
