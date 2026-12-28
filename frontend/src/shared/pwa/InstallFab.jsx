import { useState } from 'react'
import { IconSmartphone, IconX } from '@/shared/utils/icons'
import { notify } from '@/shared/utils/notify'
import { useDevice } from '@/app/device/DeviceContext'
import { usePwaInstall } from './usePwaInstall'
import { storage } from '@/shared/utils/safeStorage.js'

const KEY = 'budgee:install-prompt'
const COOLDOWN_MS = 14 * 24 * 60 * 60 * 1000 // hidden for 2 weeks after dismissing

const recentlyDismissed = () => {
  try {
    return Date.now() - Number(storage.get(KEY) || 0) < COOLDOWN_MS
  } catch {
    return false
  }
}

// Floating "Install app" pill, bottom right, until the app is installed (or dismissed).
// The profile menu keeps an "Install app" entry for later.
const InstallFab = ({ dock = true }) => {
  const { canInstall, showIosHint, install } = usePwaInstall()
  const { layout, isPwa } = useDevice()
  const [hidden, setHidden] = useState(recentlyDismissed)

  if (isPwa || hidden || !(canInstall || showIosHint)) return null

  const dismiss = () => {
    try {
      storage.set(KEY, String(Date.now()))
    } catch {
      /* storage unavailable: it reappears next visit */
    }
    setHidden(true)
  }

  const handleInstall = async () => {
    if (canInstall) {
      if ((await install()) === 'accepted') setHidden(true)
    } else {
      notify.neutral("In Safari, tap Share, then 'Add to Home Screen'", {
        duration: 6000,
      })
    }
  }

  const bottom =
    layout === 'tabs' && dock
      ? 'bottom-[calc(10.5rem+env(safe-area-inset-bottom))]'
      : 'bottom-6 sm:right-6'

  return (
    <div
      className={`fixed right-4 z-30 flex items-center rounded-full bg-foreground text-background shadow-float ${bottom}`}
    >
      <button
        type="button"
        onClick={handleInstall}
        className="flex h-11 items-center gap-2 rounded-l-full pr-2 pl-4 text-sm font-semibold outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <IconSmartphone className="size-5" aria-hidden="true" /> Install app
      </button>
      <button
        type="button"
        onClick={dismiss}
        aria-label="Dismiss"
        className="flex size-11 items-center justify-center rounded-r-full outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <IconX className="size-4" aria-hidden="true" />
      </button>
    </div>
  )
}

export default InstallFab
