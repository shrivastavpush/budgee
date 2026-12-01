import { useLayoutEffect, useRef } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import gsap from 'gsap'
import { NAV_ITEMS } from '@/shared/utils/data'
import { LuPlus } from '@/shared/utils/icons'
import { cn } from '@/shared/lib/utils'
import { haptic } from '@/shared/utils/haptics'
import { useShell } from './ShellContext'

// Floating navigation pill: three tabs (a single indicator slides between them)
// plus a primary Add button, so the most common action is always one tap away.
const DashboardDock = () => {
  const { pathname } = useLocation()
  const { openQuickAdd } = useShell()
  const tabs = NAV_ITEMS.filter((item) => item.path !== 'logout')
  const nav = useRef(null)
  const pill = useRef(null)
  const placed = useRef(false)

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
    <nav
      ref={nav}
      aria-label="Main navigation"
      style={{ viewTransitionName: 'dock' }}
      className="fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] left-1/2 z-40 flex -translate-x-1/2 items-center gap-1 rounded-full border border-border bg-card/90 p-1.5 shadow-xl backdrop-blur-md"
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
          onClick={() => pathname !== path && haptic('select')}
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
        <LuPlus aria-hidden="true" />
      </button>
    </nav>
  )
}

export default DashboardDock
