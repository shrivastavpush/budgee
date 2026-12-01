import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './app/App.jsx'
import { installHaptics } from './shared/utils/haptics.js'
import { registerPwa } from './shared/pwa/registerPwa.jsx'
import './shared/pwa/usePwaInstall.js' // capture beforeinstallprompt early

registerPwa()
installHaptics()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
)
