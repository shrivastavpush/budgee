import {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  Suspense,
} from 'react'
import {
  Link,
  Outlet,
  useLocation,
  useNavigate,
  useSearchParams,
} from 'react-router-dom'
import { toast } from 'sonner'
import {
  LuHandCoins,
  LuLogOut,
  LuPlus,
  LuSmartphone,
  LuVibrate,
  LuLoader,
  LuLock,
  LuWalletMinimal,
  LuWifiOff,
} from '@/shared/utils/icons'
import Logo from '@/shared/assets/Budgee.png'
import {
  haptic,
  isHapticsEnabled,
  setHapticsEnabled,
} from '@/shared/utils/haptics'
import axiosInstance from '@/shared/utils/axiosInstance'
import { outbox } from '@/shared/utils/outbox'
import { clearToken } from '@/shared/utils/tokenStore'
import { API_PATHS } from '@/shared/utils/apiPaths'
import { UserContext } from '@/features/auth/context/UserContextValue'
import { useUserAuth } from '@/features/auth/hooks/useUserAuth'
import { useIncome } from '@/features/income/hooks/useIncome'
import { useExpense } from '@/features/expense/hooks/useExpense'
import PrivacyToggle from '@/shared/privacy/PrivacyToggle'
import ThemeControls from '@/features/theme/components/ThemeControls'
import CharAvatar from '@/shared/ui/cards/CharAvatar'
import OfflineBanner from '@/shared/pwa/OfflineBanner'
import { usePwaInstall } from '@/shared/pwa/usePwaInstall'
import { useOnlineStatus } from '@/shared/pwa/useOnlineStatus'
import EmptyState from '@/shared/ui/EmptyState'
import { Skeleton } from '@/shared/ui/primitives/skeleton'
import QuickAddDialog from './QuickAddDialog'
import { Button } from '@/shared/ui/primitives/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/ui/primitives/dropdown-menu'
import { onTx } from '@/shared/utils/txEvents'
import LockSettings from '@/features/lock/LockSettings'
import { useLock } from '@/features/lock/LockContext'
import { useOutboxSync } from '@/shared/hooks/useOutboxSync'
import { useBudgetAlerts } from '@/features/budget/useBudgetAlerts'
import { ShellContext } from './ShellContext'
import DashboardDock from './DashboardDock'
import { useStandaloneBackStack, useTabNavigation } from './useTabNavigation'
import { usePullToRefresh } from './usePullToRefresh'
import { invalidateDashboard } from '@/shared/utils/dashboardCache'
import { StatCardSkeleton } from '@/shared/ui/skeletons'
import { DashboardPageSkeleton } from '@/features/dashboard/components/DashboardSkeleton'

const ProfileMenu = () => {
  const { user, clearUser } = useContext(UserContext)
  const navigate = useNavigate()
  const { canInstall, showIosHint, install } = usePwaInstall()
  const [haptics, setHaptics] = useState(isHapticsEnabled)
  const [lockOpen, setLockOpen] = useState(false)
  const lock = useLock()
  const isTouch = window.matchMedia('(pointer: coarse)').matches

  const handleInstall = async () => {
    if (canInstall) {
      await install()
    } else {
      toast("In Safari, tap Share, then 'Add to Home Screen'.", {
        duration: 6000,
      })
    }
  }

  const handleLogout = () => {
    // Clear the httpOnly refresh cookie server-side; fire-and-forget.
    axiosInstance.post(API_PATHS.AUTH.LOGOUT).catch(() => {})
    lock.disable() // the lock belongs to this account on this device
    outbox.clear() // never carry one account's unsent rows to the next
    clearToken()
    clearUser()
    navigate('/login', { replace: true })
    toast.success('Logged out successfully')
  }

  // Reserve the avatar's space so the header doesn't shift when the user loads.
  if (!user)
    return <div className="h-11 w-[4.25rem] shrink-0" aria-hidden="true" />

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            className="flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full p-0.5 pr-2 outline-none transition-colors hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/40"
          >
            {user.profileImageUrl ? (
              <img
                src={user.profileImageUrl}
                alt=""
                className="size-8 rounded-full object-cover"
              />
            ) : (
              <CharAvatar
                fullName={user.fullName || ''}
                width="size-8"
                height="size-8"
                style="text-xs font-bold"
              />
            )}
            <span className="sr-only">Open profile menu</span>
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel>
            <p className="truncate text-sm font-semibold">{user.fullName}</p>
            <p className="truncate text-xs font-normal text-muted-foreground">
              {user.email}
            </p>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          {(canInstall || showIosHint) && (
            <DropdownMenuItem onSelect={handleInstall}>
              <LuSmartphone aria-hidden="true" /> Install app
            </DropdownMenuItem>
          )}
          <DropdownMenuItem onSelect={() => setLockOpen(true)}>
            <LuLock aria-hidden="true" /> App lock:{' '}
            {lock.enabled ? 'On' : 'Off'}
          </DropdownMenuItem>
          {isTouch && (
            <DropdownMenuItem
              onSelect={(e) => {
                e.preventDefault() // keep the menu open so the change is visible
                const next = !haptics
                setHapticsEnabled(next)
                setHaptics(next)
                if (next) haptic('success')
              }}
            >
              <LuVibrate aria-hidden="true" /> Haptics: {haptics ? 'On' : 'Off'}
            </DropdownMenuItem>
          )}
          <DropdownMenuItem onSelect={handleLogout}>
            <LuLogOut aria-hidden="true" /> Log out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <LockSettings open={lockOpen} onClose={() => setLockOpen(false)} />
    </>
  )
}

// Route-level fallback: matches the page being opened (dashboard vs list pages).
const PageSkeleton = () => {
  const { pathname } = useLocation()
  if (pathname === '/dashboard') return <DashboardPageSkeleton />
  return (
    <div className="space-y-6" aria-hidden="true">
      <div className="space-y-2">
        <Skeleton className="h-8 w-40 sm:h-9" />
        <Skeleton className="h-5 w-72 max-w-full" />
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="grid grid-cols-2 content-start gap-4 lg:col-span-1 lg:grid-cols-1">
          <StatCardSkeleton />
          <StatCardSkeleton />
          <div className="col-span-2 lg:col-span-1">
            <StatCardSkeleton />
          </div>
        </div>
        <Skeleton className="h-80 lg:col-span-2" />
      </div>
      <Skeleton className="h-72" />
    </div>
  )
}

const TITLES = {
  '/dashboard': 'Overview',
  '/income': 'Income',
  '/expense': 'Expense',
  '/recurring': 'Recurring',
}

// Persistent layout route: the top bar, dock and quick-add dialog stay mounted
// across tab changes (so the dock indicator can animate); only the page swaps.
const AppShell = () => {
  useUserAuth()
  const { user } = useContext(UserContext)
  const { addIncome } = useIncome()
  const { addExpense } = useExpense()
  const [refreshKey, setRefreshKey] = useState(0)
  const { pull, refreshing } = usePullToRefresh(() => {
    invalidateDashboard()
    setRefreshKey((k) => k + 1)
  })
  const { pathname } = useLocation()
  const title = TITLES[pathname]
  useStandaloneBackStack()
  useBudgetAlerts()
  useOutboxSync()
  const tabClick = useTabNavigation()
  const online = useOnlineStatus()
  const [searchParams, setSearchParams] = useSearchParams()

  // App shortcuts / deep links: /dashboard?add=income opens the add dialog.
  const [quickAdd, setQuickAdd] = useState(() => {
    const add = searchParams.get('add')
    return add === 'income' || add === 'expense' ? add : null // or null = closed
  })
  useEffect(() => {
    // Drop the one-shot param so a refresh doesn't reopen the dialog.
    if (searchParams.has('add')) setSearchParams({}, { replace: true })
  }, [searchParams, setSearchParams])

  // Coming back online: refetch whatever the page is showing.
  const handleReconnect = useCallback(() => setRefreshKey((k) => k + 1), [])

  // No type given -> pick the one that matches the current page.
  const openQuickAdd = useCallback(
    (type) =>
      setQuickAdd(type || (pathname === '/income' ? 'income' : 'expense')),
    [pathname]
  )

  // Adding is optimistic: close at once; pages refetch when the server confirms.
  const handleAdd = (add) => async (payload) => {
    if (await add(payload)) setQuickAdd(null)
  }
  useEffect(() => onTx('settled', () => setRefreshKey((k) => k + 1)), [])

  const ctx = useMemo(
    () => ({ openQuickAdd, refreshKey }),
    [openQuickAdd, refreshKey]
  )

  return (
    <ShellContext.Provider value={ctx}>
      <div className="min-h-dvh bg-background text-foreground">
        {(pull > 0 || refreshing) && (
          <div
            aria-hidden="true"
            className="pointer-events-none fixed top-[calc(env(safe-area-inset-top)+3.5rem)] left-1/2 z-20 -translate-x-1/2"
            style={{
              transform: `translate(-50%, ${pull - 36}px)`,
              opacity: Math.min(1, pull / 40),
            }}
          >
            <span className="flex size-9 items-center justify-center rounded-full border border-border bg-card shadow-md">
              <LuLoader
                className={refreshing ? 'animate-spin' : ''}
                style={{
                  transform: refreshing ? undefined : `rotate(${pull * 4}deg)`,
                }}
              />
            </span>
          </div>
        )}
        <header
          style={{ viewTransitionName: 'topbar' }}
          className="sticky top-0 z-30 border-b border-border bg-background/85 pt-[env(safe-area-inset-top)] backdrop-blur-md"
        >
          <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4 sm:px-6">
            <Link
              to="/dashboard"
              onClick={tabClick('/dashboard')}
              className="flex min-h-11 items-center gap-2"
            >
              <img src={Logo} alt="" className="size-7 object-contain" />
              <span className="font-semibold tracking-tight">Budgee</span>
            </Link>
            {title && (
              <>
                <span className="hidden text-border sm:block">/</span>
                <span className="hidden text-sm font-medium text-muted-foreground sm:block">
                  {title}
                </span>
              </>
            )}

            <div className="ml-auto flex items-center gap-2">
              <PrivacyToggle />
              <ThemeControls compact />
              <ProfileMenu />
            </div>
          </div>
        </header>
        <OfflineBanner onReconnect={handleReconnect} />

        {(user || online) && (
          <main className="mx-auto max-w-6xl px-4 pt-6 pb-[calc(8rem+env(safe-area-inset-bottom))] sm:px-6 sm:pt-8">
            {user ? (
              <Suspense fallback={<PageSkeleton />}>
                <Outlet />
              </Suspense>
            ) : (
              <PageSkeleton />
            )}
          </main>
        )}
        {!user && !online && (
          <EmptyState
            icon={LuWifiOff}
            title="You're offline"
            text="Budgee needs a connection to load your data. It'll pick up again as soon as you're back online."
            action={
              <Button size="sm" onClick={() => window.location.reload()}>
                Try again
              </Button>
            }
          />
        )}
        <DashboardDock />

        <QuickAddDialog
          type={quickAdd}
          onTypeChange={setQuickAdd}
          onClose={() => setQuickAdd(null)}
          onAddIncome={handleAdd(addIncome)}
          onAddExpense={handleAdd(addExpense)}
        />
      </div>
    </ShellContext.Provider>
  )
}

export default AppShell
