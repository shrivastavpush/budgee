import { toast } from 'sonner'
import { registerSW } from 'virtual:pwa-register'

// Registers the service worker (production builds only; a no-op in dev) and
// tells the user when a new version is ready or the app works offline.
export const registerPwa = () => {
  const updateSW = registerSW({
    onNeedRefresh() {
      toast('A new version of Budgee is ready.', {
        id: 'pwa-update',
        duration: Infinity,
        action: { label: 'Reload', onClick: () => updateSW(true) },
      })
    },
    onOfflineReady() {
      toast.success('Budgee is ready to open offline.', { id: 'pwa-offline' })
    },
  })
}
