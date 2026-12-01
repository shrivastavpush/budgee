import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { LockContext } from './LockContext'
import {
  clearLock,
  markActive,
  markUnlocked,
  readConfig,
  shouldStartLocked,
} from './lockStore'

const LockScreen = lazy(() => import('./LockScreen'))

// Opaque stand-in while the lock screen code loads, so nothing behind it flashes.
const LockCover = () => (
  <div className="fixed inset-0 z-[200] bg-background" aria-hidden="true" />
)

// Locks the app when it opens, and again when it returns from the background after
// the chosen time. While it is in the background an opaque cover hides the screen,
// so the app switcher never shows balances.
export const LockProvider = ({ children }) => {
  const [config, setConfig] = useState(readConfig)
  const enabled = Boolean(config?.pin)
  const [locked, setLocked] = useState(shouldStartLocked)
  const [covered, setCovered] = useState(false)

  const refresh = useCallback(() => setConfig(readConfig()), [])

  // While unlocked and in use: remember that, so a reload is not mistaken for coming back later.
  useEffect(() => {
    if (!enabled || locked) return
    markUnlocked()
    markActive()
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') markActive()
    }, 5000)
    window.addEventListener('pagehide', markActive)
    return () => {
      clearInterval(id)
      window.removeEventListener('pagehide', markActive)
    }
  }, [enabled, locked])

  useEffect(() => {
    if (!enabled) return
    let hiddenAt = 0
    const onChange = () => {
      if (document.visibilityState === 'hidden') {
        hiddenAt = Date.now()
        markActive()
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
      {showLock && (
        <Suspense fallback={<LockCover />}>
          <LockScreen onUnlock={() => setLocked(false)} />
        </Suspense>
      )}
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
