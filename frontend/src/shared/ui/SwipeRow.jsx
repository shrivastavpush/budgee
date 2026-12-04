import { useEffect, useRef, useState } from 'react'
import { haptic } from '@/shared/utils/haptics'
import { prefersReducedMotion } from '@/shared/utils/motion'
import { SPRINGS, animateSpring, resist } from '@/shared/utils/spring'

const COMMIT_DISTANCE = 88
const COMMIT_VELOCITY = 0.55 // px per ms
const LEAVE_MS = 260

// A list row that can be swiped (touch only). Drag right/left to reveal an action
// strip that fades to solid; release past the commit point to run it. Motion is a
// real spring: it follows the finger, carries release velocity and settles with a
// little give. Desktop keeps using the row's own hover buttons.
//
//   swipeRight / swipeLeft: { label, icon, tone: 'accent'|'danger'|'warn',
//                             collapse?: boolean, onCommit }
//   `peek` nudges the row open once on mount to show that it can be swiped;
//   `onSwipe` runs when a real swipe starts.
//   `collapse` shrinks the row away before onCommit (for delete-like actions).
//   children may be a function receiving { collapseThen(fn) } so buttons can reuse it.
const SwipeRow = ({
  swipeRight,
  swipeLeft,
  disabled,
  entering,
  peek,
  onSwipe,
  children,
}) => {
  const inner = useRef(null)
  const drag = useRef(null)
  const stop = useRef(() => {})
  const [leaving, setLeaving] = useState(false)
  const enabled = !disabled && Boolean(swipeRight || swipeLeft)

  const paint = (x) => {
    const el = inner.current
    if (!el) return
    el.style.transform = x ? `translateX(${x}px)` : ''
    const box = el.parentElement
    box.style.setProperty('--r', `${Math.max(x, 0)}px`)
    box.style.setProperty('--l', `${Math.max(-x, 0)}px`)
    box.style.setProperty(
      '--swipe',
      String(Math.min(Math.abs(x) / COMMIT_DISTANCE, 1))
    )
    box.dataset.armed = Math.abs(x) >= COMMIT_DISTANCE ? '1' : ''
  }

  const springTo = (to, velocity, onDone) => {
    stop.current()
    const from = drag.current?.shown ?? currentX()
    stop.current = animateSpring({
      from,
      to,
      velocity,
      ...SPRINGS.swipe,
      onUpdate: (x) => {
        paint(x)
        if (drag.current) drag.current.shown = x
      },
      onDone,
    })
  }
  const currentX = () => {
    const m = inner.current?.style.transform.match(/-?[\d.]+/)
    return m ? Number(m[0]) : 0
  }

  const collapseThen = (fn) => {
    setLeaving(true)
    setTimeout(fn, LEAVE_MS)
  }

  // Discoverability: a short nudge toward the right-swipe action, then back.
  useEffect(() => {
    if (!peek || !enabled || prefersReducedMotion()) return
    let live = true
    const nudge = setTimeout(() => {
      if (!live || drag.current) return
      stop.current = animateSpring({
        from: 0,
        to: 44,
        ...SPRINGS.bounce,
        onUpdate: paint,
        onDone: () =>
          setTimeout(() => live && !drag.current && springTo(0, 0), 260),
      })
    }, 900)
    return () => {
      live = false
      clearTimeout(nudge)
      stop.current()
    }
    // paint/springTo only touch refs, so they are safe to leave out.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [peek, enabled])

  const handlers = enabled
    ? {
        onPointerDown: (e) => {
          if (e.pointerType === 'mouse') return
          stop.current()
          drag.current = {
            x: e.clientX,
            y: e.clientY,
            t: performance.now(),
            v: 0,
            dx: 0,
            shown: currentX(),
            on: false,
            armed: false,
          }
        },
        onPointerMove: (e) => {
          const d = drag.current
          if (!d) return
          const dx = e.clientX - d.x
          if (!d.on) {
            if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(e.clientY - d.y)) {
              d.on = true
              e.currentTarget.setPointerCapture(e.pointerId)
              haptic('tick')
              onSwipe?.()
            } else return
          }
          const allowed = dx < 0 ? Boolean(swipeLeft) : Boolean(swipeRight)
          // No action that way: a short, stiff give that pushes back like a wall.
          const next = allowed ? dx : resist(dx, 0, 18)
          const now = performance.now()
          d.v = (next - d.dx) / Math.max(now - d.t, 1)
          d.dx = next
          d.t = now
          // Past the commit point it resists, like stretching rubber.
          const shown = allowed ? resist(next, COMMIT_DISTANCE, 56) : next
          d.shown = shown
          paint(shown)
          const armed = allowed && Math.abs(next) >= COMMIT_DISTANCE
          if (armed !== d.armed) haptic(armed ? 'select' : 'tick') // detent in, detent out
          d.armed = armed
        },
        onPointerUp: () => {
          const d = drag.current
          if (!d?.on) {
            drag.current = null
            return
          }
          const action = d.dx < 0 ? swipeLeft : swipeRight
          const flick =
            performance.now() - d.t < 80 &&
            Math.abs(d.v) > COMMIT_VELOCITY &&
            Math.abs(d.dx) > 24
          const commit = Boolean(action) && (d.armed || flick)
          const velocity = d.v * 1000
          const width = inner.current?.offsetWidth ?? 400
          if (commit && action.collapse) {
            haptic('heavy')
            springTo(Math.sign(d.dx) * width, velocity, () => {
              drag.current = null
              collapseThen(action.onCommit)
            })
          } else if (commit) {
            haptic('light')
            springTo(0, velocity, () => {
              drag.current = null
            })
            action.onCommit()
          } else {
            springTo(0, velocity, () => {
              drag.current = null
            })
          }
        },
        onPointerCancel: () => springTo(0, 0, () => (drag.current = null)),
      }
    : {}

  const strip = (side, action) =>
    action && (
      <div
        aria-hidden="true"
        className="tx-strip"
        data-side={side}
        data-tone={action.tone ?? 'accent'}
      >
        <action.icon size={20} /> <span>{action.label}</span>
      </div>
    )

  return (
    <li
      data-row
      data-leaving={leaving || undefined}
      data-entering={entering || undefined}
      className="tx-row"
    >
      <div className="relative overflow-hidden">
        {enabled && strip('left', swipeRight)}
        {enabled && strip('right', swipeLeft)}
        <div
          ref={inner}
          {...handlers}
          // pan-y: vertical scrolling stays native, horizontal drags reach us.
          style={{ touchAction: enabled ? 'pan-y' : undefined }}
          className="relative bg-card"
        >
          {typeof children === 'function'
            ? children({ collapseThen })
            : children}
        </div>
      </div>
    </li>
  )
}

export default SwipeRow
