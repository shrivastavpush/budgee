import { useEffect, useRef, useState } from 'react'
import { haptic } from '@/shared/utils/haptics'
import { rubberBand } from '@/shared/utils/spring'
import { useDevice } from '@/app/device/DeviceContext.js'

const THRESHOLD = 72
const MAX = 130 // the indicator never travels further than this

// Installed app only (a browser tab has its own pull-to-refresh): pull down from the
// top of the page to reload what is on screen. Returns { pull, refreshing } so the
// shell can draw the indicator.
export const usePullToRefresh = (onRefresh) => {
  const { isPwa } = useDevice()
  const [pull, setPull] = useState(0)
  const [refreshing, setRefreshing] = useState(false)
  const state = useRef({ y: 0, active: false, armed: false })
  const refreshRef = useRef(onRefresh)
  useEffect(() => {
    refreshRef.current = onRefresh
  })

  useEffect(() => {
    if (!isPwa) return
    const s = state.current

    const onStart = (e) => {
      // Only from the very top, and not inside a sheet or menu.
      s.active =
        window.scrollY <= 0 &&
        e.touches.length === 1 &&
        !e.target.closest('[role="dialog"],[role="menu"]')
      s.y = e.touches[0].clientY
      s.armed = false
    }
    const onMove = (e) => {
      if (!s.active) return
      const dy = e.touches[0].clientY - s.y
      if (dy <= 0) {
        setPull(0)
        return
      }
      // Rubber-band: follows the finger at first, then pushes back harder and harder.
      const shown = rubberBand(dy, MAX, 0.9)
      setPull(shown)
      const armed = shown >= THRESHOLD * 0.7
      if (armed !== s.armed) haptic(armed ? 'select' : 'tick')
      s.armed = armed
    }
    const onEnd = async () => {
      if (!s.active) return
      s.active = false
      if (s.armed) {
        haptic('medium')
        setRefreshing(true)
        setPull(THRESHOLD * 0.6)
        refreshRef.current()
        await new Promise((r) => setTimeout(r, 900))
        setRefreshing(false)
      }
      setPull(0)
    }

    document.addEventListener('touchstart', onStart, { passive: true })
    document.addEventListener('touchmove', onMove, { passive: true })
    document.addEventListener('touchend', onEnd)
    document.addEventListener('touchcancel', onEnd)
    return () => {
      document.removeEventListener('touchstart', onStart)
      document.removeEventListener('touchmove', onMove)
      document.removeEventListener('touchend', onEnd)
      document.removeEventListener('touchcancel', onEnd)
    }
  }, [isPwa])

  return { pull, refreshing }
}
