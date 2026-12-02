import { useEffect, useRef, useState } from 'react'
import { outbox } from '@/shared/utils/outbox'
import { onTx } from '@/shared/utils/txEvents'
import { IconWifiOff } from '@/shared/utils/icons'
import { useOnlineStatus } from './useOnlineStatus'

// Thin notice under the top bar while the device has no connection.
// `onReconnect` runs when the connection returns (used to refetch data).
const OfflineBanner = ({ onReconnect }) => {
  const online = useOnlineStatus()
  const wasOffline = useRef(!online)
  const [waiting, setWaiting] = useState(() => outbox.size())

  // Count what is saved on this device and not sent yet.
  useEffect(() => {
    const count = () => setWaiting(outbox.size())
    const offs = [onTx('queued', count), onTx('settled', count)]
    return () => offs.forEach((off) => off())
  }, [])

  useEffect(() => {
    if (online && wasOffline.current) onReconnect?.()
    wasOffline.current = !online
  }, [online, onReconnect])

  if (online) return null
  return (
    <div
      role="status"
      className="flex items-center justify-center gap-2 bg-[var(--expense-soft)] px-4 py-2 text-xs font-medium text-[var(--expense-color)]"
    >
      <IconWifiOff aria-hidden="true" />
      {waiting > 0
        ? `You're offline. ${waiting} unsent ${waiting === 1 ? 'entry' : 'entries'} will sync when you reconnect.`
        : "You're offline. Showing saved data; new entries are kept on this device."}
    </div>
  )
}

export default OfflineBanner
