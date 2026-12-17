import { useEffect } from 'react'
import { notify } from '@/shared/utils/notify'
import { api } from '@/shared/api'
import { emitTx, onTx, outbox } from '@/shared/store'
import { invalidateTransactionData } from '@/shared/query'

let flushing = false

const flush = async () => {
  const queued = outbox.size()
  if (flushing || !queued || !navigator.onLine) return
  flushing = true
  emitTx('outbox-sync-started', { count: queued })
  try {
    const kinds = new Set()
    const { sent, dropped } = await outbox.flush(async (entry) => {
      await api.post(entry.url, entry.payload)
      kinds.add(entry.kind)
    })
    if (sent) {
      invalidateTransactionData()
      kinds.forEach((kind) => emitTx('settled', { kind }))
      notify.success(
        sent === 1
          ? 'Synced 1 saved transaction'
          : `Synced ${sent} saved transactions`
      )
    }
    if (dropped)
      notify.error(
        dropped === 1
          ? "1 offline transaction couldn't be saved and was removed"
          : `${dropped} offline transactions couldn't be saved and were removed`
      )
  } finally {
    flushing = false
    emitTx('outbox-sync-finished', { count: outbox.size() })
  }
}

// Sends queued offline transactions on start, on reconnect and when the app returns to the foreground.
export const useOutboxSync = () => {
  useEffect(() => {
    const start = setTimeout(flush, 1500)
    const onVisible = () => document.visibilityState === 'visible' && flush()
    const offQueued = onTx('queued', flush)
    window.addEventListener('online', flush)
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearTimeout(start)
      offQueued()
      window.removeEventListener('online', flush)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])
}
