import { useCallback, useContext, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import toast from 'react-hot-toast'
import {
  LuChevronDown,
  LuHandCoins,
  LuLogOut,
  LuPlus,
  LuWalletMinimal,
} from '@/shared/utils/icons'
import Logo from '@/shared/assets/Budgee.png'
import axiosInstance from '@/shared/utils/axiosInstance'
import { API_PATHS } from '@/shared/utils/apiPaths'
import { UserContext } from '@/features/auth/context/UserContextValue'
import { useUserAuth } from '@/features/auth/hooks/useUserAuth'
import { useIncome } from '@/features/income/hooks/useIncome'
import { useExpense } from '@/features/expense/hooks/useExpense'
import PrivacyToggle from '@/shared/privacy/PrivacyToggle'
import ThemeControls from '@/features/theme/components/ThemeControls'
import CharAvatar from '@/shared/ui/cards/CharAvatar'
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
import { ShellContext } from './ShellContext'
import DashboardDock from './DashboardDock'

const ProfileMenu = () => {
  const { user, clearUser } = useContext(UserContext)
  const navigate = useNavigate()

  const handleLogout = () => {
    // Clear the httpOnly refresh cookie server-side; fire-and-forget.
    axiosInstance.post(API_PATHS.AUTH.LOGOUT).catch(() => {})
    localStorage.removeItem('token')
    clearUser()
    navigate('/login')
    toast.success('Logged out successfully')
  }

  if (!user) return null

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Open profile menu"
          className="flex cursor-pointer items-center gap-1.5 rounded-full p-0.5 pr-2 outline-none transition-colors hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/40"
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
          <LuChevronDown className="text-muted-foreground" aria-hidden="true" />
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
        <DropdownMenuItem onSelect={handleLogout}>
          <LuLogOut aria-hidden="true" /> Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

const AppShell = ({ title, children }) => {
  useUserAuth()
  const { user } = useContext(UserContext)
  const { addIncome } = useIncome()
  const { addExpense } = useExpense()
  const [quickAdd, setQuickAdd] = useState(null) // 'income' | 'expense' | null
  const [refreshKey, setRefreshKey] = useState(0)
  const { pathname } = useLocation()
  const mainRef = useRef(null)

  // Soft fade/slide between pages (skipped for reduced-motion users).
  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from(mainRef.current, {
          opacity: 0,
          y: 12,
          duration: 0.4,
          ease: 'power2.out',
          clearProps: 'all',
        })
      })
      return () => mm.revert()
    },
    { dependencies: [pathname] }
  )

  // No type given -> pick the one that matches the current page.
  const openQuickAdd = useCallback(
    (type) =>
      setQuickAdd(type || (pathname === '/income' ? 'income' : 'expense')),
    [pathname]
  )

  const handleAdd = (add) => async (payload) => {
    if (await add(payload)) {
      setQuickAdd(null)
      setRefreshKey((k) => k + 1)
    }
  }

  const ctx = useMemo(
    () => ({ openQuickAdd, refreshKey }),
    [openQuickAdd, refreshKey]
  )

  return (
    <ShellContext.Provider value={ctx}>
      <div className="min-h-screen bg-background text-foreground">
        <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur-md">
          <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4 sm:px-6">
            <Link to="/dashboard" className="flex items-center gap-2">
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
              <Button size="sm" onClick={() => openQuickAdd()}>
                <LuPlus aria-hidden="true" />
                <span className="hidden sm:inline">Add transaction</span>
              </Button>
              <PrivacyToggle />
              <ThemeControls compact />
              <ProfileMenu />
            </div>
          </div>
        </header>

        {user && (
          <main
            ref={mainRef}
            className="mx-auto max-w-6xl px-4 pt-6 pb-[calc(8rem+env(safe-area-inset-bottom))] sm:px-6 sm:pt-8"
          >
            {children}
          </main>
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
