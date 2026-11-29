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
import axiosInstance from '../shared/utils/axiosInstance'
import { API_PATHS } from '../shared/utils/apiPaths'
import { Toaster } from 'react-hot-toast'
import { ThemeProvider } from '../features/theme/context/ThemeProvider'
import { PrivacyProvider } from '../shared/privacy/PrivacyProvider'

const Landing = lazy(() => import('../features/landing/pages/Landing'))
const Home = lazy(() => import('../features/dashboard/pages/Home'))
const Income = lazy(() => import('../features/income/pages/Income'))
const Expense = lazy(() => import('../features/expense/pages/Expense'))

const hasToken = () => Boolean(localStorage.getItem('token'))

const PrivateRoute = ({ children }) => {
  return hasToken() ? children : <Navigate to="/login" replace />
}

const PublicRoute = ({ children }) => {
  return hasToken() ? <Navigate to="/dashboard" replace /> : children
}

const NotFound = () => (
  <div className="flex min-h-screen flex-col items-center justify-center gap-3 px-4 text-center">
    <p className="text-sm font-semibold text-primary">404</p>
    <h1 className="text-2xl font-semibold tracking-tight">Page not found</h1>
    <Link className="text-sm font-medium text-primary underline" to="/">
      Go home
    </Link>
  </div>
)

const PageFallback = () => (
  <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
    Loading...
  </div>
)

// Local dev only: skip the login screen by calling the backend's dev-login route.
// Both flags are build-time (`import.meta.env.DEV` is false in production builds, so
// this is dead-code-eliminated) and the backend only serves the route when
// NODE_ENV=development and DEV_AUTH_BYPASS=true.
const DEV_AUTO_LOGIN =
  import.meta.env.DEV && import.meta.env.VITE_DEV_AUTO_LOGIN === 'true'

const DevAutoLogin = ({ children }) => {
  const { updateUser } = useContext(UserContext)
  const [ready, setReady] = useState(!DEV_AUTO_LOGIN || hasToken())

  useEffect(() => {
    if (ready) return
    axiosInstance
      .post(API_PATHS.AUTH.DEV_LOGIN)
      .then(({ data }) => {
        localStorage.setItem('token', data.token)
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
    <ThemeProvider>
      <PrivacyProvider>
        <UserProvider>
          <Router>
            <DevAutoLogin>
              <Suspense fallback={<PageFallback />}>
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
                    path="/dashboard"
                    element={
                      <PrivateRoute>
                        <Home />
                      </PrivateRoute>
                    }
                  />
                  <Route
                    path="/income"
                    element={
                      <PrivateRoute>
                        <Income />
                      </PrivateRoute>
                    }
                  />
                  <Route
                    path="/expense"
                    element={
                      <PrivateRoute>
                        <Expense />
                      </PrivateRoute>
                    }
                  />
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </Suspense>
            </DevAutoLogin>
          </Router>

          <Toaster
            toastOptions={{
              className: '',
              style: {
                fontSize: '13px',
              },
            }}
          />
        </UserProvider>
      </PrivacyProvider>
    </ThemeProvider>
  )
}

export default App
