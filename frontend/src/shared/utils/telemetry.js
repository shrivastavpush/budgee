// Optional error + performance reporting. Off unless VITE_TELEMETRY_URL is set, so the
// app sends nothing by default. Payloads carry no user data: message, stack, route only.
const URL_ = import.meta.env.VITE_TELEMETRY_URL
const seen = new Set()

const send = (type, data) => {
  if (!URL_) return
  const body = JSON.stringify({
    type,
    path: location.pathname,
    t: Date.now(),
    ...data,
  })
  if (!navigator.sendBeacon?.(URL_, body)) {
    fetch(URL_, { method: 'POST', body, keepalive: true }).catch(() => {})
  }
}

export const reportError = (error, source = 'ui') => {
  const message = String(error?.message ?? error).slice(0, 300)
  if (seen.has(message)) return // one report per distinct message per session
  seen.add(message)
  send('error', {
    source,
    message,
    stack: String(error?.stack ?? '').slice(0, 1500),
  })
}

export const installTelemetry = () => {
  if (!URL_) return
  addEventListener('error', (e) => reportError(e.error ?? e.message, 'window'))
  addEventListener('unhandledrejection', (e) =>
    reportError(e.reason, 'promise')
  )
  try {
    for (const type of ['largest-contentful-paint', 'layout-shift', 'event']) {
      const worst = { v: 0 }
      new PerformanceObserver((list) => {
        for (const en of list.getEntries()) {
          const v =
            type === 'layout-shift'
              ? en.hadRecentInput
                ? 0
                : en.value
              : (en.duration ?? en.startTime)
          worst.v = type === 'layout-shift' ? worst.v + v : Math.max(worst.v, v)
        }
      }).observe({ type, buffered: true, durationThreshold: 40 })
      addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden' && worst.v)
          send('vital', {
            name: type,
            value: Math.round(worst.v * 1000) / 1000,
          })
      })
    }
  } catch {
    // Browser lacks these observers; skip vitals.
  }
}
