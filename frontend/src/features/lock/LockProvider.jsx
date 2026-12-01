import { useCallback, useEffect, useMemo, useState } from 'react'
import { LockContext } from './LockContext'
import LockScreen from './LockScreen'
import { clearLock, readConfig } from './lockStore'

// Locks the app when it opens, and again when it returns from the background after
// the chosen time. While it is in the background an opaque cover hides the screen,
// so the app switcher never shows balances.
export const LockProvider = ({ children }) => {
  const [config, setConfig] = useState(readConfig)
  const enabled = Boolean(config?.pin)
  const [locked, setLocked] = useState(enabled)
  const [covered, setCovered] = useState(false)

  const refresh = useCallback(() => setConfig(readConfig()), [])

  useEffect(() => {
    if (!enabled) return
    let hiddenAt = 0
    const onChange = () => {
      if (document.visibilityState === 'hidden') {
        hiddenAt = Date.now()
        setCovered(true)
        return
      }
      const away = hiddenAt ? Date.now() - hiddenAt : 0
      if (away >= (readConfig()?.timeoutMs ?? 60_000)) setLocked(true)
      setCovered(false)
    }
    document.addEventListener('visibilitychange', onChange)
    return () => document.removeEventListener('visibilitychange', onChange)
  }, [enabled])

  const value = useMemo(
    () => ({
      enabled,
      config,
      refresh,
      lockNow: () => setLocked(true),
      disable: () => {
        clearLock()
        setConfig(null)
        setLocked(false)
      },
    }),
    [enabled, config, refresh]
  )

  const showLock = enabled && locked

  return (
    <LockContext.Provider value={value}>
      {/* inert: nothing behind the lock can be focused or read by assistive tech */}
      <div inert={showLock || covered || undefined}>{children}</div>
      {showLock && <LockScreen onUnlock={() => setLocked(false)} />}
      {covered && !showLock && (
        <div className="fixed inset-0 z-[190] flex items-center justify-center bg-background">
          <img
            src="/favicon/android-chrome-192x192.png"
            alt=""
            className="size-16 rounded-[22%]"
          />
        </div>
      )}
    </LockContext.Provider>
  )
}
