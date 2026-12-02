import { useEffect } from 'react'
import { notify } from '@/shared/utils/notify'
import axiosInstance from '../utils/axiosInstance'
import { outbox } from '../utils/outbox'
import { invalidateDashboard } from '../utils/dashboardCache'
import { emitTx } from '../utils/txEvents'

let flushing = false

const flush = async () => {
  if (flushing || !outbox.size()) return
  flushing = true
  try {
    const kinds = new Set()
    const { sent, dropped } = await outbox.flush(async (entry) => {
      await axiosInstance.post(entry.url, entry.payload)
      kinds.add(entry.kind)
    })
    if (sent) {
      invalidateDashboard()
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
  }
}

// Sends queued offline transactions on start, on reconnect and when the app returns to the foreground.
export const useOutboxSync = () => {
  useEffect(() => {
    const start = setTimeout(flush, 1500)
    const onVisible = () => document.visibilityState === 'visible' && flush()
    window.addEventListener('online', flush)
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearTimeout(start)
      window.removeEventListener('online', flush)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])
}
