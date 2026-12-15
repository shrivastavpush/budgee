import { useEffect, useRef, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { IconPayments, IconPlus, IconWallet } from '@/shared/utils/icons'
import { cn } from '@/shared/lib/utils'
import { haptic } from '@/shared/motion'
import { useShell } from '@/app/shell/ShellContext.js'
import { useTabNavigation } from '@/app/shell/useTabNavigation.js'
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
          'relative flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-full text-[0.6875rem] font-medium outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40',
          isActive ? 'font-semibold text-foreground' : 'text-muted-foreground'
        )
      }
    >
      {({ isActive }) => (
        <>
          {/* M3 active indicator: a tonal pill behind the icon. */}
          <span
            className={cn(
              'flex h-8 w-12 max-w-full items-center justify-center rounded-full transition-colors duration-200',
              isActive ? 'bg-foreground text-background' : 'bg-transparent'
            )}
          >
            <Icon aria-hidden="true" className={cn('text-[1.375rem]')} />
          </span>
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
      className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 mx-auto max-w-md rounded-full border border-border/60 bg-surface/95 shadow-float backdrop-blur-2xl backdrop-saturate-150 [box-shadow:var(--elev-float),inset_0_1px_0_rgb(255_255_255/40%)]"
      {...swipe}
    >
      <div className="grid touch-none grid-cols-5 items-center px-2 py-1.5">
        <Tab item={a} onNavigate={onNavigate} />
        <Tab item={b} onNavigate={onNavigate} />
        <div className="relative flex justify-center">
          {menu && (
            <div
              data-fab-menu
              role="menu"
              aria-label="Add"
              className="absolute bottom-[5rem] flex origin-bottom flex-col gap-2"
              style={{ animation: 'menu-in 360ms var(--spring-soft) both' }}
            >
              {[
                ['expense', 'Expense', IconPayments],
                ['income', 'Income', IconWallet],
              ].map(([type, label, Icon]) => (
                <button
                  key={type}
                  type="button"
                  role="menuitem"
                  data-haptic="light"
                  onClick={() => choose(type)}
                  className="flex min-h-12 min-w-32 cursor-pointer items-center gap-2.5 rounded-full border border-border bg-card px-5 text-sm font-semibold shadow-float outline-none"
                >
                  <Icon aria-hidden="true" className="text-primary" /> {label}
                </button>
              ))}
            </div>
          )}
          <button
            ref={fab}
            data-fab
            data-no-haptic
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
            className="flex size-14 cursor-pointer items-center justify-center rounded-full bg-primary text-2xl text-primary-foreground shadow-accent outline-none select-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            <IconPlus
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
