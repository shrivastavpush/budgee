import { useEffect, useRef, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { LuHandCoins, LuPlus, LuWalletMinimal } from '@/shared/utils/icons'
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
  const [menu, setMenu] = useState(false)
  const press = useRef({ timer: 0, long: false })
  const swipe = useSwipeUp(
    () => openQuickAdd(),
    () => fab.current
  )

  // Hold the + button for a quick choice of what to add (tap adds for the current page).
  const startPress = () => {
    press.current.long = false
    clearTimeout(press.current.timer)
    press.current.timer = setTimeout(() => {
      press.current.long = true
      haptic('medium')
      setMenu(true)
    }, 420)
  }
  const endPress = () => clearTimeout(press.current.timer)

  useEffect(() => {
    if (!menu) return
    const close = (e) => {
      if (!e.target.closest('[data-fab-menu],[data-fab]')) setMenu(false)
    }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [menu])

  const choose = (type) => {
    haptic('light')
    setMenu(false)
    openQuickAdd(type)
  }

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
        <div className="relative flex justify-center">
          {menu && (
            <div
              data-fab-menu
              role="menu"
              aria-label="Add"
              className="absolute bottom-[4.75rem] flex origin-bottom flex-col gap-2"
              style={{ animation: 'menu-in 360ms var(--spring-soft) both' }}
            >
              {[
                ['expense', 'Expense', LuHandCoins],
                ['income', 'Income', LuWalletMinimal],
              ].map(([type, label, Icon]) => (
                <button
                  key={type}
                  type="button"
                  role="menuitem"
                  onClick={() => choose(type)}
                  className="flex min-h-12 min-w-32 cursor-pointer items-center gap-2.5 rounded-full border border-border bg-card px-5 text-sm font-semibold shadow-lg outline-none"
                >
                  <Icon aria-hidden="true" className="text-primary" /> {label}
                </button>
              ))}
            </div>
          )}
          <button
            ref={fab}
            data-fab
            type="button"
            aria-label="Add transaction"
            aria-haspopup="menu"
            aria-expanded={menu}
            onPointerDown={startPress}
            onPointerUp={endPress}
            onPointerLeave={endPress}
            onPointerCancel={endPress}
            onContextMenu={(e) => e.preventDefault()}
            onClick={() => {
              if (press.current.long) {
                press.current.long = false // the hold already opened the menu
                return
              }
              setMenu(false)
              haptic('light')
              openQuickAdd()
            }}
            className="-mt-5 mb-2 flex size-14 translate-y-0 cursor-pointer items-center justify-center rounded-full bg-primary text-2xl text-primary-foreground shadow-[0_10px_24px_color-mix(in_srgb,var(--accent)_40%,transparent)] outline-none select-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            <LuPlus
              aria-hidden="true"
              className="transition-transform duration-300 ease-[var(--spring-soft)]"
              style={{ transform: menu ? 'rotate(45deg)' : undefined }}
            />
          </button>
        </div>
        <Tab item={c} onNavigate={onNavigate} />
        <Tab item={d} onNavigate={onNavigate} />
      </div>
    </nav>
  )
}

export default TabBar
