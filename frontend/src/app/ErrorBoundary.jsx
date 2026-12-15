import { Component } from 'react'
import { useLocation } from 'react-router-dom'
import { reportError } from '@/shared/utils/telemetry'
import { IconWarning } from '@/shared/utils/icons'
import { Button } from '@/shared/ui/primitives/button'
import EmptyState from '@/shared/ui/EmptyState'
import {
  isStaleBuildError,
  markAppHealthy,
  recoverFromStaleBuild,
  refreshApp,
} from '@/shared/pwa/refreshApp'

// Catches render errors so one broken screen doesn't blank the whole app.
// A stale tab or installed app after a new deploy fails to load old files; we refresh
// (dropping the old service worker's cache) once before showing the error screen.
class Boundary extends Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error) {
    console.error('Unhandled UI error:', error)
    reportError(error)
    if (isStaleBuildError(error)) recoverFromStaleBuild()
  }

  componentDidMount() {
    markAppHealthy()
  }

  componentDidUpdate(prev) {
    // Navigating elsewhere gives the app another chance.
    if (this.state.error && prev.resetKey !== this.props.resetKey) {
      this.setState({ error: null })
    }
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background px-4 text-foreground">
        <EmptyState
          tone="danger"
          icon={IconWarning}
          title="Oops, that wasn't meant to happen"
          text="This screen hit an unexpected error. Reloading usually fixes it, and your data is safe."
          action={
            <div className="flex gap-2">
              <Button size="sm" onClick={refreshApp}>
                Reload
              </Button>
              <Button asChild size="sm" variant="outline">
                <a href="/">Go home</a>
              </Button>
            </div>
          }
        />
      </div>
    )
  }
}

// Router-aware wrapper: resets whenever the route changes.
const ErrorBoundary = ({ children }) => {
  const { pathname } = useLocation()
  return <Boundary resetKey={pathname}>{children}</Boundary>
}

export default ErrorBoundary
