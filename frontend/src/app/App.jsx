import { lazy, Suspense, useContext, useEffect, useState } from 'react'
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  Link,
  useLocation,
} from 'react-router-dom'
import UserProvider from '@/features/auth/context/UserContext.jsx'
import { UserContext } from '@/features/auth/context/UserContextValue.js'
import {
  api,
  API_PATHS,
  bootstrapSession,
  hasSessionHint,
  hasToken,
  setToken,
} from '@/shared/api'
import Button from '@/shared/ui/Button.jsx'
import { Button as LinkButton } from '@/shared/ui/primitives/button'
import { Toaster } from '@/shared/ui/primitives/sonner'
import EmptyState from '@/shared/ui/EmptyState'
import { IconSearch } from '@/shared/utils/icons'
import BootScreen from './BootScreen'
import ErrorBoundary from './ErrorBoundary'
import { ThemeProvider } from '@/features/theme/context/ThemeProvider.jsx'
import { DeviceProvider } from '@/app/device/DeviceProvider.jsx'
import { LockProvider } from '@/features/lock/LockProvider.jsx'
import { PrivacyProvider } from '@/shared/privacy/PrivacyProvider.jsx'
import { homePath, isSimple, useSimpleMode } from '@/features/simple/simpleMode'

const pages = {
  AppShell: () => import('@/app/shell/AppShell.jsx'),
  Landing: () => import('@/features/landing/pages/Landing.jsx'),
  Home: () => import('@/features/dashboard/pages/Home.jsx'),
  Today: () => import('@/features/simple/pages/Today.jsx'),
  Transactions: () => import('@/features/transactions/pages/Transactions.jsx'),
  Recurring: () => import('@/features/recurring/pages/Recurring.jsx'),
  Categories: () => import('@/features/category/pages/Categories.jsx'),
  Settings: () => import('@/features/settings/pages/Settings.jsx'),
  Groups: () => import('@/features/groups/pages/Groups.jsx'),
  GroupDetail: () => import('@/features/groups/pages/GroupDetail.jsx'),
}
const AppShell = lazy(pages.AppShell)
const Landing = lazy(pages.Landing)
const Home = lazy(pages.Home)
const Today = lazy(pages.Today)
const Transactions = lazy(pages.Transactions)
const Recurring = lazy(pages.Recurring)
const Categories = lazy(pages.Categories)
const Settings = lazy(pages.Settings)
const Groups = lazy(pages.Groups)
const GroupDetail = lazy(pages.GroupDetail)

// Start downloading the current page's chunk now, in parallel with the session
// refresh, instead of after it (avoids a request waterfall on cold loads).
const PRELOAD = {
  '/dashboard': pages.Home,
  '/today': pages.Today,
  '/transactions': pages.Transactions,
  '/recurring': pages.Recurring,
  '/categories': pages.Categories,
  '/settings': pages.Settings,
  '/groups': pages.Groups,
}
if (hasToken() || hasSessionHint()) {
  pages.AppShell() // the layout chunk, in parallel with the page's own chunk
  PRELOAD[location.pathname]?.()
} else if (['/', '/login', '/signup'].includes(location.pathname))
  pages.Landing()

// Once the app is idle, warm every page chunk so tab switches never wait on a download.
if (hasToken() || hasSessionHint()) {
  const warm = () =>
    [
      pages.Home,
      pages.Transactions,
      pages.Recurring,
      pages.Categories,
      pages.Settings,
      pages.Groups,
    ].forEach((load) => load())
  if ('requestIdleCallback' in window)
    requestIdleCallback(warm, { timeout: 3000 })
  else setTimeout(warm, 1500)
}

// Simple mode has no dashboard: links to it (sign-in, shortcuts, share target) land on
// Today with their query intact. Today sends everyone else back to the dashboard.
const ModeGate = ({ simple, children }) => {
  const on = useSimpleMode()
  const { search } = useLocation()
  if (on === simple) return children
  return <Navigate to={homePath(on) + search} replace />
}

const PrivateRoute = ({ children }) => {
  return hasToken() ? children : <Navigate to="/login" replace />
}

const PublicRoute = ({ children }) => {
  return hasToken() ? <Navigate to="/dashboard" replace /> : children
}

const NotFound = () => (
  <div className="flex min-h-dvh items-center justify-center px-4">
    <EmptyState
      icon={IconSearch}
      title="We can't find that page"
      text="The link may be broken, or the page has moved."
      action={
        <LinkButton asChild size="sm">
          <Link to={hasToken() ? homePath(isSimple()) : '/'}>
            {hasToken() ? 'Back to dashboard' : 'Back to home'}
          </Link>
        </LinkButton>
      }
    />
  </div>
)

// Local dev only: skip the login screen by calling the backend's dev-login route.
// Both flags are build-time (`import.meta.env.DEV` is false in production builds, so
// this is dead-code-eliminated) and the backend only serves the route when
// NODE_ENV=development and DEV_AUTH_BYPASS=true.
const DEV_AUTO_LOGIN =
  import.meta.env.DEV && import.meta.env.VITE_DEV_AUTO_LOGIN === 'true'

// Restores the session (from the refresh cookie) before any route renders, so
// the guards below can trust hasToken().
const SessionBootstrap = ({ children }) => {
  const [ready, setReady] = useState(hasToken)
  const [restoreError, setRestoreError] = useState(false)
  const [attempt, setAttempt] = useState(0)

  // Waiting for a connection: try again by itself when it returns or the app is
  // brought back to the front, so nobody has to find the button.
  useEffect(() => {
    if (!restoreError) return
    const retry = () => {
      if (!navigator.onLine || document.visibilityState === 'hidden') return
      setRestoreError(false)
      setAttempt((value) => value + 1)
    }
    window.addEventListener('online', retry)
    document.addEventListener('visibilitychange', retry)
    return () => {
      window.removeEventListener('online', retry)
      document.removeEventListener('visibilitychange', retry)
    }
  }, [restoreError])

  useEffect(() => {
    if (ready) return
    let active = true
    bootstrapSession()
      .then(() => active && setReady(true))
      .catch(() => active && setRestoreError(true))
    return () => {
      active = false
    }
  }, [attempt, ready])

  if (restoreError) {
    return (
      <div className="flex min-h-dvh items-center justify-center px-5">
        <div className="w-full max-w-sm rounded-card border border-border/60 bg-card p-6 text-center shadow-card">
          <h1 className="type-title-lg">Couldn’t restore your session</h1>
          <p className="mt-2 mb-5 text-sm text-muted-foreground">
            {navigator.onLine
              ? 'The server may be waking up. Your sign-in hasn’t been cleared; try again in a moment.'
              : 'You’re offline. Budgee will open as soon as you’re back online, and your sign-in hasn’t been cleared.'}
          </p>
          <Button
            onClick={() => {
              setRestoreError(false)
              setAttempt((value) => value + 1)
            }}
          >
            Try again
          </Button>
        </div>
      </div>
    )
  }
  return ready ? children : <BootScreen />
}

const DevAutoLogin = ({ children }) => {
  const { updateUser } = useContext(UserContext)
  const [ready, setReady] = useState(!DEV_AUTO_LOGIN || hasToken())

  useEffect(() => {
    if (ready) return
    api
      .post(API_PATHS.AUTH.DEV_LOGIN)
      .then(({ data }) => {
        setToken(data.token)
        updateUser(data.user)
      })
      .catch(() =>
        console.warn(
          'Dev auto-login failed. Is the backend running with DEV_AUTH_BYPASS=true?'
        )
      )
      .finally(() => setReady(true))
  }, [ready, updateUser])

  return ready ? children : <BootScreen />
}

const App = () => {
  return (
    <DeviceProvider>
      <ThemeProvider>
        <PrivacyProvider>
          <UserProvider>
            <LockProvider>
              <Router>
                <SessionBootstrap>
                  <DevAutoLogin>
                    <ErrorBoundary>
                      <Suspense fallback={<BootScreen />}>
                        <Routes>
                          <Route
                            path="/"
                            element={
                              <PublicRoute>
                                <Landing />
                              </PublicRoute>
                            }
                          />
                          <Route
                            path="/login"
                            element={
                              <PublicRoute>
                                <Landing />
                              </PublicRoute>
                            }
                          />
                          <Route
                            path="/signup"
                            element={
                              <PublicRoute>
                                <Landing />
                              </PublicRoute>
                            }
                          />
                          <Route
                            element={
                              <PrivateRoute>
                                <AppShell />
                              </PrivateRoute>
                            }
                          >
                            <Route
                              path="/dashboard"
                              element={
                                <ModeGate simple={false}>
                                  <Home />
                                </ModeGate>
                              }
                            />
                            <Route
                              path="/today"
                              element={
                                <ModeGate simple>
                                  <Today />
                                </ModeGate>
                              }
                            />
                            <Route
                              path="/transactions"
                              element={<Transactions />}
                            />
                            {/* Old links: income and expense are filters of one list now. */}
                            <Route
                              path="/income"
                              element={
                                <Navigate
                                  to="/transactions?type=income"
                                  replace
                                />
                              }
                            />
                            <Route
                              path="/expense"
                              element={
                                <Navigate
                                  to="/transactions?type=expense"
                                  replace
                                />
                              }
                            />
                            <Route path="/recurring" element={<Recurring />} />
                            <Route
                              path="/categories"
                              element={<Categories />}
                            />
                            <Route path="/groups" element={<Groups />} />
                            <Route
                              path="/groups/:id"
                              element={<GroupDetail />}
                            />
                            <Route path="/settings" element={<Settings />} />
                          </Route>
                          <Route path="*" element={<NotFound />} />
                        </Routes>
                      </Suspense>
                    </ErrorBoundary>
                  </DevAutoLogin>
                </SessionBootstrap>
              </Router>
            </LockProvider>

            <Toaster />
          </UserProvider>
        </PrivacyProvider>
      </ThemeProvider>
    </DeviceProvider>
  )
}

export default App
