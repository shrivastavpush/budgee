import { lazy, Suspense, useContext, useEffect, useState } from 'react'
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  Link,
} from 'react-router-dom'
import UserProvider from '../features/auth/context/UserContext'
import { UserContext } from '../features/auth/context/UserContextValue'
import api, { bootstrapSession } from '../shared/utils/apiClient'
import { hasSessionHint, hasToken, setToken } from '../shared/utils/tokenStore'
import { API_PATHS } from '../shared/utils/apiPaths'
import Button from '../shared/ui/Button'
import { Toaster } from '@/shared/ui/primitives/sonner'
import AppShell from './shell/AppShell'
import LaunchShell from './shell/LaunchShell'
import ErrorBoundary from './ErrorBoundary'
import { ThemeProvider } from '../features/theme/context/ThemeProvider'
import { DeviceProvider } from './device/DeviceProvider'
import { LockProvider } from '../features/lock/LockProvider'
import { PrivacyProvider } from '../shared/privacy/PrivacyProvider'

const pages = {
  Landing: () => import('../features/landing/pages/Landing'),
  Home: () => import('../features/dashboard/pages/Home'),
  Income: () => import('../features/income/pages/Income'),
  Expense: () => import('../features/expense/pages/Expense'),
  Recurring: () => import('../features/recurring/pages/Recurring'),
  Categories: () => import('../features/category/pages/Categories'),
  Settings: () => import('../features/settings/pages/Settings'),
}
const Landing = lazy(pages.Landing)
const Home = lazy(pages.Home)
const Income = lazy(pages.Income)
const Expense = lazy(pages.Expense)
const Recurring = lazy(pages.Recurring)
const Categories = lazy(pages.Categories)
const Settings = lazy(pages.Settings)

// Start downloading the current page's chunk now, in parallel with the session
// refresh, instead of after it (avoids a request waterfall on cold loads).
const PRELOAD = {
  '/dashboard': pages.Home,
  '/income': pages.Income,
  '/expense': pages.Expense,
  '/recurring': pages.Recurring,
  '/categories': pages.Categories,
  '/settings': pages.Settings,
}
if (hasToken() || hasSessionHint()) PRELOAD[location.pathname]?.()
else if (['/', '/login', '/signup'].includes(location.pathname)) pages.Landing()

// Once the app is idle, warm every page chunk so tab switches never wait on a download.
if (hasToken() || hasSessionHint()) {
  const warm = () =>
    [
      pages.Home,
      pages.Income,
      pages.Expense,
      pages.Recurring,
      pages.Categories,
      pages.Settings,
    ].forEach((load) => load())
  if ('requestIdleCallback' in window)
    requestIdleCallback(warm, { timeout: 3000 })
  else setTimeout(warm, 1500)
}

const PrivateRoute = ({ children }) => {
  return hasToken() ? children : <Navigate to="/login" replace />
}

const PublicRoute = ({ children }) => {
  return hasToken() ? <Navigate to="/dashboard" replace /> : children
}

const NotFound = () => (
  <div className="flex min-h-dvh flex-col items-center justify-center gap-3 px-4 text-center">
    <p className="text-sm font-semibold text-primary">404</p>
    <h1 className="text-2xl font-semibold tracking-tight">Page not found</h1>
    <Link className="text-sm font-medium text-primary underline" to="/">
      Go home
    </Link>
  </div>
)

// Same markup as the splash in index.html, so there is no visual jump when React takes over.
const PageFallback = () => (
  <div
    className="splash splash-static"
    role="status"
    aria-label="Loading Budgee"
  >
    <img
      src="/favicon/android-chrome-192x192.png"
      alt=""
      className="splash-logo"
    />
    <span className="splash-name">Budgee</span>
    <span className="splash-bar" aria-hidden="true" />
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
        <div className="w-full max-w-sm rounded-3xl border border-border/60 bg-card p-6 text-center shadow-card">
          <h1 className="text-lg font-semibold">
            Couldn’t restore your session
          </h1>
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
  // A returning user gets the app's own chrome straight away (see LaunchShell).
  return ready ? (
    children
  ) : hasSessionHint() ? (
    <LaunchShell />
  ) : (
    <PageFallback />
  )
}

// Page code still downloading: keep the app's layout if we are inside it.
const RouteFallback = () => (hasToken() ? <LaunchShell /> : <PageFallback />)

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

  return ready ? children : <PageFallback />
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
                      <Suspense fallback={<RouteFallback />}>
                        <Routes>
                          <Route
                            element={
                              <PublicRoute>
                                <Landing />
                              </PublicRoute>
                            }
                          >
                            <Route path="/" />
                            <Route path="/login" />
                            <Route path="/signup" />
                          </Route>
                          <Route
                            element={
                              <PrivateRoute>
                                <AppShell />
                              </PrivateRoute>
                            }
                          >
                            <Route path="/dashboard" element={<Home />} />
                            <Route path="/income" element={<Income />} />
                            <Route path="/expense" element={<Expense />} />
                            <Route path="/recurring" element={<Recurring />} />
                            <Route
                              path="/categories"
                              element={<Categories />}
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
