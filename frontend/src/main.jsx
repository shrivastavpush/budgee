import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './app/App.jsx'
import { installHaptics } from './shared/utils/haptics.js'
import { installMotion } from './shared/utils/motion.js'
import { registerPwa } from './shared/pwa/registerPwa.jsx'
import './shared/pwa/usePwaInstall.js' // capture beforeinstallprompt early

installMotion() // before render: the first frame already obeys the motion setting
registerPwa()
installHaptics()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
)
