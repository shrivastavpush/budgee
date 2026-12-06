import { notify } from '@/shared/utils/notify'
import { registerSW } from 'virtual:pwa-register'

const UPDATE_CHECK_MS = 60 * 60 * 1000

// Registers the service worker (production builds only; a no-op in dev) and
// tells the user when a new version is ready or the app works offline.
export const registerPwa = () => {
  const updateSW = registerSW({
    // An installed app can stay open for days (iOS rarely reloads it), so look for a
    // new version hourly and whenever the app comes back to the foreground.
    onRegisteredSW(_url, registration) {
      if (!registration) return
      const check = () => {
        if (navigator.onLine) registration.update().catch(() => {})
      }
      setInterval(check, UPDATE_CHECK_MS)
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') check()
      })
    },
    onNeedRefresh() {
      notify.neutral('A new version of Budgee is ready', {
        id: 'pwa-update',
        duration: Infinity,
        action: { label: 'Reload', onClick: () => updateSW(true) },
      })
    },
    onOfflineReady() {
      notify.success('Budgee is ready to open offline.', { id: 'pwa-offline' })
    },
  })
}
