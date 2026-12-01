import { useCallback, useSyncExternalStore } from 'react'

const isStandalone = () =>
  window.matchMedia('(display-mode: standalone)').matches ||
  window.navigator.standalone === true

// iOS Safari never fires beforeinstallprompt; users add it via Share > Add to Home Screen.
const isIOS = () =>
  /iphone|ipad|ipod/i.test(window.navigator.userAgent) ||
  (window.navigator.platform === 'MacIntel' &&
    window.navigator.maxTouchPoints > 1)

// beforeinstallprompt fires once, often before any component mounts (route chunks,
// auth check). Capture it at import time (main.jsx) so it is never missed.
let deferred = null
let installed = typeof window !== 'undefined' && isStandalone()
const listeners = new Set()
const emit = () => listeners.forEach((l) => l())

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    deferred = e
    emit()
  })
  window.addEventListener('appinstalled', () => {
    deferred = null
    installed = true
    emit()
  })
}

const subscribe = (cb) => {
  listeners.add(cb)
  return () => listeners.delete(cb)
}
const getAvailable = () => Boolean(deferred)
const getInstalled = () => installed

export const usePwaInstall = () => {
  const available = useSyncExternalStore(subscribe, getAvailable)
  const isInstalled = useSyncExternalStore(subscribe, getInstalled)

  const install = useCallback(async () => {
    if (!deferred) return 'unavailable'
    const evt = deferred
    // The event is single-use: clear it whether accepted or dismissed.
    deferred = null
    emit()
    evt.prompt()
    const { outcome } = await evt.userChoice
    return outcome // 'accepted' | 'dismissed'
  }, [])

  return {
    installed: isInstalled,
    canInstall: available && !isInstalled,
    showIosHint: !isInstalled && isIOS(),
    install,
  }
}
