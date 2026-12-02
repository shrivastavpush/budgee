import { useRef } from 'react'
import { haptic } from '@/shared/utils/haptics'
import { SPRINGS, animateSpring, rubberBand } from '@/shared/utils/spring'

const TRIGGER_DISTANCE = 56
const TRIGGER_VELOCITY = 0.5 // px per ms
const lifted = (dy) => -rubberBand(dy, 90, 0.8) // how far the button follows the finger

// Swipe up from the dock or the bottom edge to add a transaction, mirroring the
// swipe-down that closes the sheet. `lift` is moved with the finger as feedback.
export const useSwipeUp = (onTrigger, getLift) => {
  const g = useRef(null)

  // Let go: the lifted element springs back to rest (with its own overshoot).
  const reset = (from) => {
    const el = getLift()
    if (!el) return
    el.style.transition = 'none'
    animateSpring({
      from,
      to: 0,
      ...SPRINGS.bounce,
      onUpdate: (y) => el.style.setProperty('--tw-translate-y', `${y}px`),
      onDone: () => el.style.removeProperty('--tw-translate-y'),
    })
  }

  return {
    onPointerDown: (e) => {
      if (e.pointerType === 'mouse') return
      g.current = {
        x: e.clientX,
        y: e.clientY,
        t: performance.now(),
        v: 0,
        dy: 0,
        on: false,
        armed: false,
      }
    },
    onPointerMove: (e) => {
      const d = g.current
      if (!d) return
      const dy = d.y - e.clientY
      if (!d.on) {
        // Only vertical, upward intent starts the gesture (taps and sideways drags pass through).
        if (dy > 8 && dy > Math.abs(e.clientX - d.x)) {
          d.on = true
          e.currentTarget.setPointerCapture(e.pointerId)
          haptic('tick')
        } else return
      }
      const now = performance.now()
      d.v = (dy - d.dy) / Math.max(now - d.t, 1)
      d.dy = dy
      d.t = now
      const el = getLift()
      if (el) {
        el.style.transition = 'none'
        // Rubber-band: follows the finger, with growing resistance.
        // Tailwind composes `translate` from this variable, keeping the dock centred.
        el.style.setProperty('--tw-translate-y', `${lifted(dy)}px`)
      }
      const armed = dy > TRIGGER_DISTANCE
      if (armed !== d.armed) haptic(armed ? 'select' : 'tick') // crossing the threshold
      d.armed = armed
    },
    onPointerUp: () => {
      const d = g.current
      g.current = null
      if (!d?.on) return
      const flick = performance.now() - d.t < 80 && d.v > TRIGGER_VELOCITY
      if (d.dy > TRIGGER_DISTANCE || (flick && d.dy > 24)) onTrigger()
      reset(lifted(d.dy))
    },
    onPointerCancel: () => {
      const d = g.current
      g.current = null
      if (d?.on) reset(lifted(d.dy))
    },
  }
}
