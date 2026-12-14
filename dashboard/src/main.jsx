import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/inter/400.css'
import '@fontsource/inter/500.css'
import '@fontsource/inter/600.css'
import '@fontsource/inter/700.css'
import './styles/theme.css'
import './styles/app.css'
import { bindOwnerIntake } from '../../src/liveIntake.ts'
import App from './App.jsx'
import { requireOwnerSession } from './auth'
import { bootOwnerDashboard } from '../../src/ownerSession.ts'
import { BRAND } from './config'

document.title = BRAND.title

const session = await bootOwnerDashboard((href) => window.location.replace(href))
if (session) {
  bindOwnerIntake(session)
  if (requireOwnerSession()) {
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}
}
