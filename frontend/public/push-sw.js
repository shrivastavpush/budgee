// Imported by the generated service worker (see `importScripts` in vite.config.js).
// Shows a reminder when the server sends one, and opens the app when it is tapped.
// The payload is { title, body, url, tag } written by the server (modules/push).
self.addEventListener('push', (event) => {
  const read = () => {
    try {
      return event.data ? event.data.json() : {}
    } catch {
      return {}
    }
  }
  const data = read()
  const title = typeof data.title === 'string' ? data.title : 'Budgee'
  event.waitUntil(
    self.registration.showNotification(title, {
      body: typeof data.body === 'string' ? data.body : '',
      icon: '/favicon/android-chrome-192x192.png',
      badge: '/favicon/android-chrome-192x192.png',
      tag: typeof data.tag === 'string' ? data.tag : 'budgee',
      data: { url: typeof data.url === 'string' ? data.url : '/dashboard' },
    })
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  // Only paths inside this app: a payload can never send people elsewhere.
  const raw = event.notification.data?.url
  const path =
    typeof raw === 'string' && raw.startsWith('/') && !raw.startsWith('//')
      ? raw
      : '/dashboard'
  const target = new URL(path, self.location.origin).href
  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((windows) => {
        for (const w of windows) {
          if ('focus' in w) {
            w.navigate(target).catch(() => {})
            return w.focus()
          }
        }
        return self.clients.openWindow(target)
      })
  )
})
