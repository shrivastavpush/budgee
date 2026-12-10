// Offline write queue. A transaction added with no connection is kept on the device
// (localStorage) and sent when the network returns. Every entry carries a clientId
// the server uses to ignore a retry it already stored, so nothing is added twice.
const KEY = 'budgee-outbox'

export const createOutbox = (storage = globalThis.localStorage) => {
  const read = () => {
    try {
      return JSON.parse(storage.getItem(KEY)) ?? []
    } catch {
      return []
    }
  }
  const write = (items) => storage.setItem(KEY, JSON.stringify(items))

  return {
    list: read,
    size: () => read().length,
    add: (entry) => write([...read(), entry]),
    remove: (id) => write(read().filter((e) => e.id !== id)),
    clear: () => storage.removeItem(KEY),

    // Sends entries oldest first with `send(entry)`. Stops at the first network
    // failure (still offline); drops an entry the server rejects for good (4xx).
    // Returns { sent, dropped, remaining }.
    async flush(send) {
      let sent = 0
      let dropped = 0
      for (const entry of read()) {
        try {
          await send(entry)
          sent++
        } catch (error) {
          const status = error?.response?.status
          if (
            !error?.response ||
            status >= 500 ||
            status === 401 ||
            status === 429
          )
            break // try again later
          dropped++ // 4xx: retrying would fail the same way
        }
        this.remove(entry.id)
      }
      return { sent, dropped, remaining: read().length }
    },
  }
}

export const outbox = createOutbox()
export const newClientId = () =>
  globalThis.crypto?.randomUUID?.() ??
  `c-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
