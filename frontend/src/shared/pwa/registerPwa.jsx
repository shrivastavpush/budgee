import toast from 'react-hot-toast'
import { registerSW } from 'virtual:pwa-register'

// Registers the service worker (production builds only; a no-op in dev) and
// tells the user when a new version is ready or the app works offline.
export const registerPwa = () => {
  const updateSW = registerSW({
    onNeedRefresh() {
      toast(
        (t) => (
          <span className="flex items-center gap-3 text-sm">
            A new version of Budgee is ready.
            <button
              type="button"
              className="rounded-lg bg-primary px-3 py-1.5 font-semibold text-primary-foreground"
              onClick={() => {
                toast.dismiss(t.id)
                updateSW(true)
              }}
            >
              Reload
            </button>
          </span>
        ),
        { id: 'pwa-update', duration: Infinity }
      )
    },
    onOfflineReady() {
      toast.success('Budgee is ready to open offline.', { id: 'pwa-offline' })
    },
  })
}
