import { useEffect } from 'react'
import { notify } from '@/shared/utils/notify'
import { usePwaInstall } from './usePwaInstall'

const KEY = 'budgee:install-prompt'
const COOLDOWN_MS = 14 * 24 * 60 * 60 * 1000 // re-ask after 2 weeks
const DELAY_MS = 8000 // let the user settle in first

const recentlyHandled = () => {
  try {
    return Date.now() - Number(localStorage.getItem(KEY) || 0) < COOLDOWN_MS
  } catch {
    return false
  }
}
const markHandled = () => {
  try {
    localStorage.setItem(KEY, String(Date.now()))
  } catch {
    /* storage unavailable: worst case we ask again next visit */
  }
}

// One-time "Install Budgee" toast once the browser says the app is installable.
// Renders nothing; dismissing or installing silences it for two weeks.
const InstallPrompt = () => {
  const { canInstall, install } = usePwaInstall()

  useEffect(() => {
    if (!canInstall || recentlyHandled()) return
    const t = setTimeout(() => {
      notify.neutral('Install Budgee for quick access, even offline.', {
        id: 'pwa-install',
        duration: 15000,
        onDismiss: markHandled,
        onAutoClose: markHandled,
        action: {
          label: 'Install',
          onClick: () => {
            markHandled()
            install()
          },
        },
      })
    }, DELAY_MS)
    return () => clearTimeout(t)
  }, [canInstall, install])

  return null
}

export default InstallPrompt
