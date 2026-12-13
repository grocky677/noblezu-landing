import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/inter/400.css'
import '@fontsource/inter/500.css'
import '@fontsource/inter/600.css'
import '@fontsource/inter/700.css'
import '@fontsource/inter/800.css'
import './styles/base.css'
import './styles/theme.css'
import './styles/shell.css'
import './styles/app.css'
import './styles/widgets.css'
import './styles/frame.css'
import './styles/crm.css'
import './styles/board.css'
import './styles/pages/messages.css'
import './styles/pages/calls.css'
import './styles/pages/files.css'
import './styles/pages/recordings.css'
import './styles/pages/saved.css'
import './styles/pages/profile.css'
import './styles/pages/settings.css'
import './styles/owner.css'
import App from './App.jsx'
import { requireOwnerSession } from './auth'
import { BRAND } from './config'

document.title = BRAND.title

if (requireOwnerSession()) {
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}
