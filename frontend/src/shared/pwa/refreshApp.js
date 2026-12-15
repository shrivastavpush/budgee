const RELOAD_FLAG = 'budgee-chunk-reload'

// A stale installed app (old service worker + old cached files) keeps serving files a new
// release no longer has, and a plain reload is answered by that same worker. This drops
// the worker and its caches first, so the reload fetches the current release.
export const refreshApp = async () => {
  try {
    const regs = (await navigator.serviceWorker?.getRegistrations()) ?? []
    await Promise.all(regs.map((r) => r.unregister()))
    const keys = (await globalThis.caches?.keys()) ?? []
    await Promise.all(keys.map((k) => caches.delete(k)))
  } catch {
    // Nothing to clear (or blocked): reloading is still the best we can do.
  }
  window.location.reload()
}

// A file that fails to load (new release deployed, old tab or installed app open) is
// fixed by refreshing once; the flag stops a loop if the server really is down.
export const recoverFromStaleBuild = () => {
  if (sessionStorage.getItem(RELOAD_FLAG)) return false
  sessionStorage.setItem(RELOAD_FLAG, '1')
  refreshApp()
  return true
}

// Once the app has stayed up for a while it is healthy: a later deploy may refresh again.
export const markAppHealthy = () =>
  setTimeout(() => sessionStorage.removeItem(RELOAD_FLAG), 15000)

// Matches how browsers word a failed lazy import (Chrome, Safari, Firefox) and the
// "wrong MIME type" error a host's index.html fallback causes for a missing script.
export const isStaleBuildError = (error) =>
  /dynamically imported module|Loading chunk|Importing a module script failed|Unable to preload CSS|MIME type/i.test(
    String(error?.message ?? error)
  )
