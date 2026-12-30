import { useCallback, useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { notify } from '@/shared/utils/notify'
import { useDevice } from '@/app/device/DeviceContext.js'
import { homePath, useSimpleMode } from '@/features/simple/simpleMode'

// Installed app: Back should behave like a native app, not retrace every tab.
//   Dashboard -> tab        push     (history: dashboard, tab)
//   tab -> another tab      replace  (history: dashboard, tab)
//   tab -> dashboard        go back  (history: dashboard)
//   Back on the dashboard   exits the app (nothing left to go back to)
// In a normal browser tab this does nothing, so Back keeps working as usual.
export const useTabNavigation = () => {
  const { isPwa } = useDevice()
  const HOME = homePath(useSimpleMode())
  const navigate = useNavigate()
  const { pathname } = useLocation()

  // Returns a click handler for a link to `path`; falls through to the normal
  // link behaviour outside the installed app.
  return useCallback(
    (path) => (e) => {
      if (!isPwa || path === pathname) return
      e.preventDefault()
      if (path === HOME) {
        if ((window.history.state?.idx ?? 0) > 0) navigate(-1)
        else navigate(HOME, { replace: true })
      } else {
        navigate(path, {
          replace: pathname !== HOME,
          viewTransition: true,
        })
      }
    },
    [navigate, pathname, isPwa, HOME]
  )
}

const EXIT_WINDOW_MS = 2000
let exitArmedUntil = 0

// Dashboard in the installed app: the first Back shows "Back again to exit" and the
// second (within 2s) really leaves. A guard history entry sits above the dashboard so
// the first Back has something to pop instead of closing the app.
const useExitConfirm = () => {
  const { isPwa } = useDevice()
  const HOME = homePath(useSimpleMode())
  const { pathname } = useLocation()

  useEffect(() => {
    if (!isPwa || pathname !== HOME) return
    const pushGuard = () =>
      history.pushState({ ...history.state, __exitGuard: true }, '')
    if (!history.state?.__exitGuard) pushGuard()

    const onPop = () => {
      // Only when Back landed on the real dashboard entry (not on a guard, a modal
      // entry or another page).
      if (window.location.pathname !== HOME) return
      if (history.state?.__exitGuard || history.state?.__modal) return
      if (Date.now() < exitArmedUntil) {
        exitArmedUntil = 0
        history.back() // leaves the app
        return
      }
      exitArmedUntil = Date.now() + EXIT_WINDOW_MS
      notify.neutral('Press back again to exit', {
        id: 'exit-confirm',
        duration: EXIT_WINDOW_MS,
      })
      pushGuard()
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [pathname, isPwa, HOME])
}

// Call once in the shell. Opened straight onto a tab (shortcut, deep link)? Put the
// dashboard underneath it so Back goes there first.
export const useStandaloneBackStack = () => {
  useExitConfirm()
  const { isPwa } = useDevice()
  const HOME = homePath(useSimpleMode())
  const navigate = useNavigate()
  const { pathname } = useLocation()

  useEffect(() => {
    if (!isPwa || pathname === HOME) return
    if ((window.history.state?.idx ?? 0) > 0) return
    const here = window.location.pathname + window.location.search
    navigate(HOME, { replace: true })
    navigate(here)
    // only on first mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
}
