import { useLayoutEffect, useRef } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import gsap from 'gsap'
import { NAV_ITEMS } from '@/shared/utils/data'
import { IconPlus } from '@/shared/utils/icons'
import { cn } from '@/shared/lib/utils'
import { haptic } from '@/shared/utils/haptics'
import { useShell } from './ShellContext'
import { useTabNavigation } from './useTabNavigation'

const TRIGGER_DISTANCE = 56
const TRIGGER_VELOCITY = 0.5 // px per ms

// Swipe up from the dock or the bottom edge to add a transaction, mirroring the
// swipe-down that closes the sheet. `lift` is moved with the finger as feedback.
const useSwipeUp = (onTrigger, getLift) => {
  const g = useRef(null)

  const reset = () => {
    const el = getLift()
    if (!el) return
    el.style.transition = 'translate 320ms cubic-bezier(0.32, 0.72, 0, 1)'
    el.style.removeProperty('--tw-translate-y')
    setTimeout(() => (el.style.transition = ''), 330)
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
        el.style.setProperty(
          '--tw-translate-y',
          `${-Math.min(dy, 120) * 0.55}px`
        )
      }
      const armed = dy > TRIGGER_DISTANCE
      if (armed && !d.armed) haptic('select') // crossing the threshold
      d.armed = armed
    },
    onPointerUp: () => {
      const d = g.current
      g.current = null
      if (!d?.on) return
      const flick = performance.now() - d.t < 80 && d.v > TRIGGER_VELOCITY
      if (d.dy > TRIGGER_DISTANCE || (flick && d.dy > 24)) onTrigger()
      reset()
    },
    onPointerCancel: () => {
      const d = g.current
      g.current = null
      if (d?.on) reset()
    },
  }
}

// Floating navigation pill: three tabs (a single indicator slides between them)
// plus a primary Add button, so the most common action is always one tap away.
const DashboardDock = () => {
  const { pathname } = useLocation()
  const { openQuickAdd } = useShell()
  const tabClick = useTabNavigation()
  const tabs = NAV_ITEMS.filter((item) => item.path !== 'logout')
  const nav = useRef(null)
  const pill = useRef(null)
  const placed = useRef(false)
  const swipe = useSwipeUp(
    () => openQuickAdd(),
    () => nav.current
  )
  const edgeSwipe = useSwipeUp(
    () => openQuickAdd(),
    () => nav.current
  )

  useLayoutEffect(() => {
    const active = nav.current?.querySelector('[aria-current="page"]')
    if (!active || !pill.current) return
    const props = { x: active.offsetLeft, width: active.offsetWidth }
    if (placed.current) {
      gsap.to(pill.current, { ...props, duration: 0.4, ease: 'power3.inOut' })
    } else {
      gsap.set(pill.current, props)
      placed.current = true
    }
  }, [pathname])

  return (
    <>
      {/* Touch only: a strip along the bottom edge (above the home indicator) that
          also accepts the swipe-up, so the gesture works from anywhere low on screen. */}
      <div
        aria-hidden="true"
        className="fixed inset-x-0 bottom-[env(safe-area-inset-bottom)] z-30 hidden h-14 touch-none pointer-coarse:block"
        {...edgeSwipe}
      />
      <nav
        ref={nav}
        aria-label="Main navigation"
        style={{ viewTransitionName: 'dock' }}
        {...swipe}
        className="fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] left-1/2 z-40 flex touch-none -translate-x-1/2 items-center gap-1 rounded-full border border-border bg-card/90 p-1.5 shadow-float backdrop-blur-md"
      >
        <span
          ref={pill}
          aria-hidden="true"
          className="absolute top-1.5 bottom-1.5 left-0 rounded-full bg-primary"
        />
        {tabs.map(({ id, label, icon: Icon, path }) => (
          <NavLink
            key={id}
            to={path}
            viewTransition
            aria-label={label}
            onClick={(e) => {
              if (pathname !== path) haptic('select')
              tabClick(path)(e)
            }}
            className={({ isActive }) =>
              cn(
                'relative z-10 flex items-center gap-2 min-h-11 rounded-full px-4 py-2.5 text-sm font-medium transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40',
                isActive
                  ? 'text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              )
            }
          >
            <Icon aria-hidden="true" className="text-base" />
            <span className="hidden sm:inline">{label}</span>
          </NavLink>
        ))}

        <span aria-hidden="true" className="mx-1 h-6 w-px bg-border" />

        <button
          type="button"
          aria-label="Add transaction"
          onClick={() => {
            haptic('light')
            openQuickAdd()
          }}
          className="flex size-10 cursor-pointer items-center justify-center rounded-full bg-foreground text-lg text-background outline-none transition-transform hover:scale-105 focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          <IconPlus aria-hidden="true" />
        </button>
      </nav>
    </>
  )
}

export default DashboardDock
