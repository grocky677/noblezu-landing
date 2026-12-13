import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/inter/400.css'
import '@fontsource/inter/500.css'
import '@fontsource/inter/600.css'
import '@fontsource/inter/700.css'
import './owner/owner.css'
import OwnerApp from './owner/OwnerApp'
import { requireOwnerSession } from './auth'
import { BRAND } from './config'

document.title = BRAND.title

if (requireOwnerSession()) {
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <OwnerApp />
    </StrictMode>,
  )
}
