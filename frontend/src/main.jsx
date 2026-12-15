import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from '@/app/App.jsx'
import { installHaptics, installMotion } from '@/shared/motion'
import { installTelemetry } from '@/shared/utils/telemetry'
import { registerPwa } from '@/shared/pwa/registerPwa.jsx'
import '@/shared/pwa/usePwaInstall.js' // capture beforeinstallprompt early
import { recoverFromStaleBuild } from '@/shared/pwa/refreshApp'

// Vite raises this when a lazy chunk or its CSS can't be fetched (a new release replaced
// the files this tab or installed app still expects).
window.addEventListener('vite:preloadError', (e) => {
  if (recoverFromStaleBuild()) e.preventDefault()
})

installMotion() // before render: the first frame already obeys the motion setting
registerPwa()
installHaptics()

installTelemetry()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
)
