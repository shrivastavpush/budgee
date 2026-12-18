import {
  Suspense,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { Outlet, useLocation, useSearchParams } from 'react-router-dom'
import { IconWifiOff } from '@/shared/utils/icons'
import { UserContext } from '@/features/auth/context/UserContextValue'
import { useUserAuth } from '@/features/auth/hooks/useUserAuth'
import { useIncome } from '@/features/income/hooks/useIncome'
import { useExpense } from '@/features/expense/hooks/useExpense'
import OfflineBanner from '@/shared/pwa/OfflineBanner'
import InstallFab from '@/shared/pwa/InstallFab'
import { useOnlineStatus } from '@/shared/pwa/useOnlineStatus'
import EmptyState from '@/shared/ui/EmptyState'
import { Button } from '@/shared/ui/primitives/button'
import { prefetchWhenIdle } from '@/features/transactions/prefetch'
import { invalidateAll } from '@/shared/query'
import { useOutboxSync } from '@/shared/hooks/useOutboxSync'
import { useBudgetAlerts } from '@/features/budget/useBudgetAlerts'
import { useDevice } from '@/app/device/DeviceContext.js'
import Sidebar from '@/app/layout/Sidebar.jsx'
import Rail from '@/app/layout/Rail.jsx'
import TabBar from '@/app/layout/TabBar.jsx'
import Fab from '@/app/layout/Fab.jsx'
import TopBar from '@/app/layout/TopBar.jsx'
import PageSkeleton from '@/app/layout/PageSkeleton.jsx'
import PullIndicator from '@/app/layout/PullIndicator.jsx'
import QuickAddDialog from './QuickAddDialog'
import { isShare, parsePrefill } from '@/features/transactions/prefill'
import { ShellContext } from './ShellContext'
import { useStandaloneBackStack } from './useTabNavigation'
import { useShortcuts } from './useShortcuts'
import { useRouteA11y } from './useRouteA11y'
import { contentPad, mainClass } from './shellLayout'
import { usePullToRefresh } from './usePullToRefresh'

const STALE_AFTER_MS = 3 * 60 * 1000

// Persistent layout route: navigation, top bar and the quick-add dialog stay mounted
// across page changes; only the page swaps. What surrounds the page depends on the
// device: a sidebar on large screens, a bottom tab bar on phones and the installed app.
// A faint colour at the top of each section, so every page has its own mood.
const WASH = {
  '/dashboard': 'var(--accent)',
  '/transactions': 'var(--wash-coral)',
  '/expense': 'var(--wash-coral)',
  '/income': 'var(--wash-green)',
  '/groups': 'var(--wash-blue)',
  '/recurring': 'var(--wash-violet)',
  '/categories': 'var(--wash-amber)',
  '/settings': 'var(--wash-slate)',
}
const washFor = (path) =>
  WASH[path] ??
  (path.startsWith('/groups') ? WASH['/groups'] : WASH['/dashboard'])

const AppShell = () => {
  useUserAuth()
  const { user } = useContext(UserContext)
  const { layout, isPwa } = useDevice()
  const { addIncome } = useIncome()
  const { addExpense } = useExpense()
  const { pull, refreshing } = usePullToRefresh(() => {
    invalidateAll()
  })
  const { pathname } = useLocation()
  useRouteA11y(pathname)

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
  // ?name=&amount=&note= fill the form; the share sheet sends ?title=&text= (a new expense).
  const [quickAdd, setQuickAdd] = useState(() => {
    const add = searchParams.get('add')
    if (add === 'income' || add === 'expense') return add
    return isShare(searchParams) ? 'expense' : null // or null = closed
  })
  const [prefill, setPrefill] = useState(() =>
    quickAdd ? parsePrefill(searchParams) : null
  )
  useEffect(() => {
    // Drop the one-shot params so a refresh doesn't reopen the dialog.
    if (['add', 'title', 'text'].some((k) => searchParams.has(k))) {
      setSearchParams({}, { replace: true })
    }
  }, [searchParams, setSearchParams])

  // Coming back online: refetch whatever the page is showing.
  const handleReconnect = useCallback(() => invalidateAll(), [])

  // Back in the app after a while (a phone left in a pocket): the screen may be stale,
  // so refetch it. Short trips to another app leave it alone.
  useEffect(() => {
    let hiddenAt = 0
    const onChange = () => {
      if (document.visibilityState === 'hidden') hiddenAt = Date.now()
      else if (hiddenAt && Date.now() - hiddenAt > STALE_AFTER_MS) {
        hiddenAt = 0
        if (navigator.onLine) invalidateAll()
      }
    }
    document.addEventListener('visibilitychange', onChange)
    return () => document.removeEventListener('visibilitychange', onChange)
  }, [])

  // No type given -> pick the one that matches the current page. On a trip or group's
  // page (or when a group id is passed) new entries are tagged with it by default.
  const [quickAddGroup, setQuickAddGroup] = useState(null)
  const [fabAction, setFabAction] = useState(null)
  const addType = useRef('expense')
  const setAddType = useCallback((t) => {
    addType.current = t || 'expense'
  }, [])
  const openQuickAdd = useCallback(
    (type, groupId) => {
      setQuickAddGroup(
        groupId ?? pathname.match(/^\/groups\/([0-9a-f]{24})$/i)?.[1] ?? null
      )
      setQuickAdd(type || addType.current)
    },
    [pathname]
  )

  // Adding is optimistic: close at once; pages refetch when the server confirms.
  const handleAdd = (add) => async (payload) => {
    if (await add(payload)) setQuickAdd(null)
  }

  useShortcuts(openQuickAdd)

  const ctx = useMemo(
    () => ({
      openQuickAdd,
      setAddType,
      fabAction,
      setFabAction,
    }),
    [openQuickAdd, setAddType, fabAction]
  )

  const sidebar = layout === 'sidebar'
  const rail = layout === 'rail'

  return (
    <ShellContext.Provider value={ctx}>
      <div className="app-in min-h-dvh bg-background text-foreground">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-full focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground"
        >
          Skip to content
        </a>
        <div
          aria-hidden="true"
          className="page-wash"
          style={{ '--wash': washFor(pathname) }}
        />
        {isPwa && <PullIndicator pull={pull} refreshing={refreshing} />}
        {sidebar && <Sidebar />}
        {rail && <Rail />}

        <div className={contentPad(layout)}>
          <TopBar />
          <OfflineBanner onReconnect={handleReconnect} />
          <InstallFab />

          {(user || online) && (
            <main
              id="main"
              tabIndex={-1}
              style={{ outline: 'none' }}
              className={mainClass(layout)}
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

        {!sidebar && !rail && (
          <>
            <TabBar />
            <Fab />
          </>
        )}

        <QuickAddDialog
          type={quickAdd}
          defaultGroupId={quickAddGroup}
          prefill={prefill}
          onTypeChange={setQuickAdd}
          onClose={() => {
            setQuickAdd(null)
            setPrefill(null) // only the first open (the link) is pre-filled
          }}
          onAddIncome={handleAdd(addIncome)}
          onAddExpense={handleAdd(addExpense)}
        />
      </div>
    </ShellContext.Provider>
  )
}

export default AppShell
