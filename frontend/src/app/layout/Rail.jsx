import { NavLink } from 'react-router-dom'
import { IconPlus } from '@/shared/utils/icons'
import Logo from '@/shared/assets/Budgee.webp'
import { cn } from '@/shared/lib/utils'
import { useShell } from '@/app/shell/ShellContext.js'
import { useTabNavigation } from '@/app/shell/useTabNavigation.js'
import { useSimpleMode } from '@/features/simple/simpleMode'
import { navItemsFor } from './navItems'

// Material navigation rail for tablets (768 to 1023px): a slim column with the Add
// button on top and icon + label destinations below. Phones use the TabBar and
// desktop uses the Sidebar.
const Rail = () => {
  const { openQuickAdd } = useShell()
  const tabClick = useTabNavigation()
  const simple = useSimpleMode()

  return (
    <aside
      aria-label="Navigation rail"
      className="fixed inset-y-0 left-0 z-30 flex w-20 flex-col items-center gap-6 border-r border-border bg-surface-low py-5"
    >
      <img src={Logo} alt="" className="size-8 object-contain" />

      <button
        type="button"
        aria-label="Add transaction"
        onClick={() => openQuickAdd()}
        className="flex size-14 cursor-pointer items-center justify-center rounded-control bg-primary text-2xl text-primary-foreground shadow-accent outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <IconPlus aria-hidden="true" />
      </button>

      <nav aria-label="Main navigation" className="flex flex-col gap-3">
        {navItemsFor(simple).map(({ id, label, icon: Icon, path }) => (
          <NavLink
            key={id}
            to={path}
            viewTransition
            onClick={tabClick(path)}
            className={({ isActive }) =>
              cn(
                'flex w-16 flex-col items-center gap-1 rounded-control py-1 text-[0.6875rem] font-medium outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40',
                isActive
                  ? 'font-semibold text-foreground'
                  : 'text-muted-foreground'
              )
            }
          >
            {({ isActive }) => (
              <>
                <span
                  className={cn(
                    'flex h-8 w-14 items-center justify-center rounded-full transition-colors duration-200',
                    isActive ? 'bg-accent-soft' : 'bg-transparent'
                  )}
                >
                  <Icon
                    aria-hidden="true"
                    className={cn(
                      'text-[1.375rem]',
                      isActive && 'text-primary'
                    )}
                  />
                </span>
                {label}
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </aside>
  )
}

export default Rail
