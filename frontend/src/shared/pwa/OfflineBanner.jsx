import { useEffect, useRef } from 'react'
import { IconWifiOff } from '@/shared/utils/icons'
import { useOnlineStatus } from './useOnlineStatus'

// Thin notice under the top bar while the device has no connection.
// `onReconnect` runs when the connection returns (used to refetch data).
const OfflineBanner = ({ onReconnect }) => {
  const online = useOnlineStatus()
  const wasOffline = useRef(!online)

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
      You're offline. Your data can't load or save until you reconnect.
    </div>
  )
}

export default OfflineBanner
