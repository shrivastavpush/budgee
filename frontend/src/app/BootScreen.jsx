import { useEffect, useState } from 'react'
import { IconSpinner } from '@/shared/utils/icons'

// A sleeping server takes up to a minute to wake: say so instead of looking frozen.
const SLOW_AFTER_MS = 4000

// Launch screen: always black, with the mascot and the app's spinner, in every theme.
// Mirrors the `.boot` block in index.html so React taking over doesn't flicker.
const BootScreen = () => {
  const [slow, setSlow] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setSlow(true), SLOW_AFTER_MS)
    return () => clearTimeout(t)
  }, [])
  return (
    <div
      className="fixed inset-0 flex flex-col items-center justify-center gap-7 bg-black"
      role="status"
      aria-label="Loading Budgee"
    >
      <img src="/boot-mascot.webp" alt="" width="128" height="128" />
      <IconSpinner className="size-7 animate-spin text-[var(--accent)]" />
      {slow && (
        <p className="max-w-xs px-6 text-center text-sm text-white/70">
          Waking up the server after a break. This can take up to a minute.
        </p>
      )}
    </div>
  )
}

export default BootScreen
