import { Link, NavLink } from 'react-router-dom'
import { IconPlus } from '@/shared/utils/icons'
import Logo from '@/shared/assets/Budgee.webp'
import { Button } from '@/shared/ui/primitives/button'
import { cn } from '@/shared/lib/utils'
import { useShell } from '@/app/shell/ShellContext.js'
import { useTabNavigation } from '@/app/shell/useTabNavigation.js'
import { useSimpleMode, homePath } from '@/features/simple/simpleMode'
import { navItemsFor } from './navItems'

// Desktop navigation (>= 1024px): always visible, labelled, with Add up top where the
// mouse already is. Phones and the installed app use the TabBar instead.
const Sidebar = () => {
  const { openQuickAdd } = useShell()
  const tabClick = useTabNavigation()
  const simple = useSimpleMode()

  return (
    <aside
      aria-label="Sidebar"
      className="fixed top-3 bottom-3 left-3 z-30 flex w-[14.25rem] flex-col rounded-sheet border border-border/50 bg-surface px-4 py-5 shadow-card"
    >
      <Link
        to={homePath(simple)}
        onClick={tabClick(homePath(simple))}
        className="flex items-center gap-2.5 rounded-full px-2 py-1.5 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
      >
        <img src={Logo} alt="" className="size-8 object-contain" />
        <span className="font-display text-xl font-bold tracking-tight">
          Budgee
        </span>
      </Link>

      <Button className="mt-7 h-14 text-base" onClick={() => openQuickAdd()}>
        <IconPlus aria-hidden="true" /> Add transaction
      </Button>

      <nav aria-label="Main navigation" className="mt-6 flex flex-col gap-1">
        {navItemsFor(simple).map(({ id, label, icon: Icon, path }) => (
          <NavLink
            key={id}
            to={path}
            viewTransition
            onClick={tabClick(path)}
            className={({ isActive }) =>
              cn(
                'flex min-h-12 items-center gap-3 rounded-full px-4 text-[0.9375rem] font-medium outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40',
                isActive
                  ? 'bg-foreground font-semibold text-background'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              )
            }
          >
            <Icon aria-hidden="true" className="text-lg" />
            {label}
          </NavLink>
        ))}
      </nav>

      <p className="mt-auto px-3 text-xs text-muted-foreground">
        Shortcuts: N add · / search · G then D, T, E, I, G or R to go to a page.
      </p>
    </aside>
  )
}

export default Sidebar
