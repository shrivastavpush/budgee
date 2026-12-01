import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './app/App.jsx'
import { installHaptics } from './shared/utils/haptics.js'
import { registerPwa } from './shared/pwa/registerPwa.jsx'

registerPwa()
installHaptics()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
)
