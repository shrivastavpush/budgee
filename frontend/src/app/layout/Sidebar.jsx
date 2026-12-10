import { Link, NavLink } from 'react-router-dom'
import { IconPlus } from '@/shared/utils/icons'
import Logo from '@/shared/assets/Budgee.webp'
import { Button } from '@/shared/ui/primitives/button'
import { cn } from '@/shared/lib/utils'
import { useShell } from '@/app/shell/ShellContext.js'
import { useTabNavigation } from '@/app/shell/useTabNavigation.js'
import { SIDEBAR_ITEMS } from './navItems'

// Desktop navigation (>= 1024px): always visible, labelled, with Add up top where the
// mouse already is. Phones and the installed app use the TabBar instead.
const Sidebar = () => {
  const { openQuickAdd } = useShell()
  const tabClick = useTabNavigation()

  return (
    <aside
      aria-label="Sidebar"
      className="fixed inset-y-0 left-0 z-30 flex w-60 flex-col border-r border-border bg-surface-low px-4 py-5"
    >
      <Link
        to="/dashboard"
        onClick={tabClick('/dashboard')}
        className="flex items-center gap-2.5 rounded-full px-2 py-1.5 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
      >
        <img src={Logo} alt="" className="size-8 object-contain" />
        <span className="text-lg font-semibold tracking-tight">Budgee</span>
      </Link>

      <Button
        className="mt-6 h-14 rounded-2xl text-base shadow-accent"
        onClick={() => openQuickAdd()}
      >
        <IconPlus aria-hidden="true" /> Add transaction
      </Button>

      <nav aria-label="Main navigation" className="mt-6 flex flex-col gap-1">
        {SIDEBAR_ITEMS.map(({ id, label, icon: Icon, path }) => (
          <NavLink
            key={id}
            to={path}
            viewTransition
            onClick={tabClick(path)}
            className={({ isActive }) =>
              cn(
                'flex min-h-11 items-center gap-3 rounded-full px-3 text-sm font-medium outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40',
                isActive
                  ? 'bg-accent-soft font-semibold text-primary'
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
