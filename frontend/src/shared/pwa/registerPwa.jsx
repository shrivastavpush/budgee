import { notify } from '@/shared/utils/notify'
import { registerSW } from 'virtual:pwa-register'

// Registers the service worker (production builds only; a no-op in dev) and
// tells the user when a new version is ready or the app works offline.
export const registerPwa = () => {
  const updateSW = registerSW({
    onNeedRefresh() {
      notify.neutral('A new version of Budgee is ready.', {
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
