import { useEffect, useRef, useState } from 'react'
import { onTx, outbox } from '@/shared/store'
import { IconRefresh, IconWifiOff } from '@/shared/utils/icons'
import { useOnlineStatus } from './useOnlineStatus'

// Thin notice under the top bar while the device has no connection.
// `onReconnect` runs when the connection returns (used to refetch data).
const OfflineBanner = ({ onReconnect }) => {
  const online = useOnlineStatus()
  const wasOffline = useRef(!online)
  const [waiting, setWaiting] = useState(() => outbox.size())
  const [syncing, setSyncing] = useState(false)

  // Count what is saved on this device and not sent yet.
  useEffect(() => {
    const count = () => setWaiting(outbox.size())
    const offs = [
      onTx('queued', count),
      onTx('settled', count),
      onTx('outbox-sync-started', () => {
        count()
        setSyncing(true)
      }),
      onTx('outbox-sync-finished', () => {
        count()
        setSyncing(false)
      }),
    ]
    return () => offs.forEach((off) => off())
  }, [])

  useEffect(() => {
    if (online && wasOffline.current) onReconnect?.()
    wasOffline.current = !online
  }, [online, onReconnect])

  if (online && waiting === 0) return null

  const message = online
    ? syncing
      ? waiting > 0
        ? `Syncing ${waiting} saved ${waiting === 1 ? 'transaction' : 'transactions'}…`
        : 'Finishing sync…'
      : `Saved on this device. ${waiting} ${waiting === 1 ? 'transaction is' : 'transactions are'} waiting to sync.`
    : waiting > 0
      ? `You're offline. ${waiting} unsent ${waiting === 1 ? 'entry' : 'entries'} will sync when you reconnect.`
      : "You're offline. Showing saved data; new entries are kept on this device."
  const StatusIcon = online ? IconRefresh : IconWifiOff

  return (
    <div
      role="status"
      className={`flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium ${
        online
          ? 'bg-accent-soft text-foreground'
          : 'bg-[var(--expense-soft)] text-[var(--expense-color)]'
      }`}
    >
      <StatusIcon
        aria-hidden="true"
        className={syncing ? 'animate-spin' : undefined}
      />
      {message}
    </div>
  )
}

export default OfflineBanner
