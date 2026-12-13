import { createContext, useContext } from 'react'

/** Jet's own data and navigation — the shared shell (theme, toasts, intro) still comes from useApp(). */
export const CrmContext = createContext(null)

export const useCrm = () => useContext(CrmContext)
