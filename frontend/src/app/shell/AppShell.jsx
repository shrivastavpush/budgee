import {
  Suspense,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
} from 'react'
import { Outlet, useLocation, useSearchParams } from 'react-router-dom'
import { IconWifiOff } from '@/shared/utils/icons'
import { UserContext } from '@/features/auth/context/UserContextValue'
import { useUserAuth } from '@/features/auth/hooks/useUserAuth'
import { useIncome } from '@/features/income/hooks/useIncome'
import { useExpense } from '@/features/expense/hooks/useExpense'
import OfflineBanner from '@/shared/pwa/OfflineBanner'
import InstallPrompt from '@/shared/pwa/InstallPrompt'
import { useOnlineStatus } from '@/shared/pwa/useOnlineStatus'
import EmptyState from '@/shared/ui/EmptyState'
import { Button } from '@/shared/ui/primitives/button'
import { onTx } from '@/shared/utils/txEvents'
import { invalidateDashboard } from '@/shared/utils/dashboardCache'
import { prefetchWhenIdle } from '@/shared/utils/prefetch'
import { useOutboxSync } from '@/shared/hooks/useOutboxSync'
import { useBudgetAlerts } from '@/features/budget/useBudgetAlerts'
import { useDevice } from '../device/DeviceContext'
import Sidebar from '../layout/Sidebar'
import Rail from '../layout/Rail'
import TabBar from '../layout/TabBar'
import TopBar from '../layout/TopBar'
import PageSkeleton from '../layout/PageSkeleton'
import PullIndicator from '../layout/PullIndicator'
import QuickAddDialog from './QuickAddDialog'
import { ShellContext } from './ShellContext'
import { useStandaloneBackStack } from './useTabNavigation'
import { useShortcuts } from './useShortcuts'
import { usePullToRefresh } from './usePullToRefresh'

const STALE_AFTER_MS = 3 * 60 * 1000

// Persistent layout route: navigation, top bar and the quick-add dialog stay mounted
// across page changes; only the page swaps. What surrounds the page depends on the
// device: a sidebar on large screens, a bottom tab bar on phones and the installed app.
const AppShell = () => {
  useUserAuth()
  const { user } = useContext(UserContext)
  const { layout, isPwa } = useDevice()
  const { addIncome } = useIncome()
  const { addExpense } = useExpense()
  const [refreshKey, setRefreshKey] = useState(0)
  const { pull, refreshing } = usePullToRefresh(() => {
    invalidateDashboard()
    setRefreshKey((k) => k + 1)
  })
  const { pathname } = useLocation()

  // Every page opens at the top (tabs keep one scroll position otherwise).
  useLayoutEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  useStandaloneBackStack()
  useBudgetAlerts()
  useOutboxSync()
  useEffect(() => {
    const id = setTimeout(prefetchWhenIdle, 1500) // after the first screen has settled
    return () => clearTimeout(id)
  }, [])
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

  // Back in the app after a while (a phone left in a pocket): the screen may be stale,
  // so refetch it. Short trips to another app leave it alone.
  useEffect(() => {
    let hiddenAt = 0
    const onChange = () => {
      if (document.visibilityState === 'hidden') hiddenAt = Date.now()
      else if (hiddenAt && Date.now() - hiddenAt > STALE_AFTER_MS) {
        hiddenAt = 0
        if (navigator.onLine) setRefreshKey((k) => k + 1)
      }
    }
    document.addEventListener('visibilitychange', onChange)
    return () => document.removeEventListener('visibilitychange', onChange)
  }, [])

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

  useShortcuts(openQuickAdd)

  const ctx = useMemo(
    () => ({ openQuickAdd, refreshKey }),
    [openQuickAdd, refreshKey]
  )

  const sidebar = layout === 'sidebar'
  const rail = layout === 'rail'

  return (
    <ShellContext.Provider value={ctx}>
      <div className="min-h-dvh bg-background text-foreground">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-full focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground"
        >
          Skip to content
        </a>
        {isPwa && <PullIndicator pull={pull} refreshing={refreshing} />}
        {sidebar && <Sidebar />}
        {rail && <Rail />}

        <div className={sidebar ? 'pl-60' : rail ? 'pl-20' : undefined}>
          <TopBar />
          <OfflineBanner onReconnect={handleReconnect} />
          {!isPwa && <InstallPrompt />}

          {(user || online) && (
            <main
              id="main"
              tabIndex={-1}
              style={{ outline: 'none' }}
              className={
                sidebar
                  ? 'mx-auto max-w-[84rem] px-8 pt-8 pb-16 xl:px-10'
                  : rail
                    ? 'mx-auto max-w-3xl px-6 pt-6 pb-16'
                    : 'mx-auto max-w-3xl px-4 pt-5 pb-[calc(6.5rem+env(safe-area-inset-bottom))]'
              }
            >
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
              icon={IconWifiOff}
              title="You're offline"
              text="Budgee needs a connection to load your data. It'll pick up again as soon as you're back online."
              action={
                <Button size="sm" onClick={() => window.location.reload()}>
                  Try again
                </Button>
              }
            />
          )}
        </div>

        {!sidebar && !rail && <TabBar />}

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
