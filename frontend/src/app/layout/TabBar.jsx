import { useRef } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { LuPlus } from '@/shared/utils/icons'
import { cn } from '@/shared/lib/utils'
import { haptic } from '@/shared/utils/haptics'
import { useShell } from '../shell/ShellContext'
import { useTabNavigation } from '../shell/useTabNavigation'
import { useSwipeUp } from './useSwipeUp'
import { TAB_ITEMS } from './navItems'

const Tab = ({ item, onNavigate }) => {
  const { icon: Icon, label, path } = item
  return (
    <NavLink
      to={path}
      viewTransition
      onClick={onNavigate(path)}
      className={({ isActive }) =>
        cn(
          'relative flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-xl text-[0.6875rem] font-medium outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40',
          isActive ? 'text-primary' : 'text-muted-foreground'
        )
      }
    >
      {({ isActive }) => (
        <>
          <span
            aria-hidden="true"
            className={cn(
              'absolute top-0 h-0.5 w-8 rounded-full bg-primary transition-opacity duration-200',
              isActive ? 'opacity-100' : 'opacity-0'
            )}
          />
          <Icon aria-hidden="true" className="text-[1.375rem]" />
          {label}
        </>
      )}
    </NavLink>
  )
}

// Bottom tab bar for phones and the installed app (< 1024px): thumb-reachable, with
// the Add button in the middle. Swiping up on it also opens Add.
const TabBar = () => {
  const { pathname } = useLocation()
  const { openQuickAdd } = useShell()
  const tabClick = useTabNavigation()
  const fab = useRef(null)
  const swipe = useSwipeUp(
    () => openQuickAdd(),
    () => fab.current
  )

  const onNavigate = (path) => {
    const go = tabClick(path)
    return (e) => {
      if (pathname !== path) haptic('select')
      go(e)
    }
  }
  const [a, b, c, d] = TAB_ITEMS

  return (
    <nav
      aria-label="Main navigation"
      style={{ viewTransitionName: 'tabbar' }}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md"
      {...swipe}
    >
      <div className="mx-auto grid max-w-lg touch-none grid-cols-5 items-end px-2 pt-1">
        <Tab item={a} onNavigate={onNavigate} />
        <Tab item={b} onNavigate={onNavigate} />
        <div className="flex justify-center">
          <button
            ref={fab}
            type="button"
            aria-label="Add transaction"
            onClick={() => {
              haptic('light')
              openQuickAdd()
            }}
            className="-mt-5 mb-2 flex size-14 translate-y-0 cursor-pointer items-center justify-center rounded-full bg-primary text-2xl text-primary-foreground shadow-[0_10px_24px_color-mix(in_srgb,var(--accent)_40%,transparent)] outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            <LuPlus aria-hidden="true" />
          </button>
        </div>
        <Tab item={c} onNavigate={onNavigate} />
        <Tab item={d} onNavigate={onNavigate} />
      </div>
    </nav>
  )
}

export default TabBar
