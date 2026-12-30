import { NavLink, useLocation } from 'react-router-dom'
import { cn } from '@/shared/lib/utils'
import { haptic } from '@/shared/motion'
import { useTabNavigation } from '@/app/shell/useTabNavigation.js'
import { useSimpleMode } from '@/features/simple/simpleMode'
import { tabItemsFor } from './navItems'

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

// Bottom tab bar for phones and the installed app (< 1024px): four tabs within thumb
// reach. Adding lives on the floating + (see Fab).
const TabBar = () => {
  const { pathname } = useLocation()
  const tabClick = useTabNavigation()
  const items = tabItemsFor(useSimpleMode())

  const onNavigate = (path) => {
    const go = tabClick(path)
    return (e) => {
      if (pathname !== path) haptic('select')
      go(e)
    }
  }

  return (
    <nav
      aria-label="Main navigation"
      style={{ viewTransitionName: 'tabbar' }}
      className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 mx-auto max-w-md rounded-full border border-border/60 bg-surface/95 shadow-float backdrop-blur-2xl backdrop-saturate-150 [box-shadow:var(--elev-float),inset_0_1px_0_rgb(255_255_255/40%)]"
    >
      <div
        className={cn(
          'grid items-center px-2 py-1.5',
          items.length === 3 ? 'grid-cols-3' : 'grid-cols-4'
        )}
      >
        {items.map((item) => (
          <Tab key={item.path} item={item} onNavigate={onNavigate} />
        ))}
      </div>
    </nav>
  )
}

export default TabBar
