import { Component } from 'react'
import { useLocation } from 'react-router-dom'
import { LuTriangleAlert } from '@/shared/utils/icons'
import { Button } from '@/shared/ui/primitives/button'
import EmptyState from '@/shared/ui/EmptyState'

const CHUNK_ERROR =
  /dynamically imported module|Loading chunk|Importing a module script failed/i
const RELOAD_FLAG = 'budgee-chunk-reload'

// Catches render errors so one broken screen doesn't blank the whole app.
// A stale tab after a new deploy fails to load old chunks; we reload once to
// pick up the new version before showing the error screen.
class Boundary extends Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error) {
    console.error('Unhandled UI error:', error)
    if (CHUNK_ERROR.test(String(error?.message))) {
      if (!sessionStorage.getItem(RELOAD_FLAG)) {
        sessionStorage.setItem(RELOAD_FLAG, '1')
        window.location.reload()
      }
    }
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
          icon={LuTriangleAlert}
          title="Something went wrong"
          text="This screen hit an unexpected error. Reloading usually fixes it; your data is safe."
          action={
            <div className="flex gap-2">
              <Button size="sm" onClick={() => window.location.reload()}>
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
