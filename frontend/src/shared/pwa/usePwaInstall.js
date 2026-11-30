import { useCallback, useEffect, useState } from 'react'

const isStandalone = () =>
  window.matchMedia('(display-mode: standalone)').matches ||
  window.navigator.standalone === true

// iOS Safari never fires beforeinstallprompt; users add it via Share > Add to Home Screen.
const isIOS = () =>
  /iphone|ipad|ipod/i.test(window.navigator.userAgent) ||
  (window.navigator.platform === 'MacIntel' &&
    window.navigator.maxTouchPoints > 1)

// Keep the event across components/mounts (it only fires once per page load).
let deferred = null

export const usePwaInstall = () => {
  const [available, setAvailable] = useState(Boolean(deferred))
  const [installed, setInstalled] = useState(isStandalone)

  useEffect(() => {
    const onPrompt = (e) => {
      e.preventDefault()
      deferred = e
      setAvailable(true)
    }
    const onInstalled = () => {
      deferred = null
      setAvailable(false)
      setInstalled(true)
    }
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  const install = useCallback(async () => {
    if (!deferred) return 'unavailable'
    deferred.prompt()
    const { outcome } = await deferred.userChoice
    deferred = null
    setAvailable(false)
    return outcome // 'accepted' | 'dismissed'
  }, [])

  return {
    installed,
    canInstall: available && !installed,
    // Show manual steps on iOS Safari where there is no install event.
    showIosHint: !installed && isIOS(),
    install,
  }
}
