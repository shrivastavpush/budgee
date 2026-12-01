import { LuRefreshCw, LuTriangleAlert } from '@/shared/utils/icons'
import { Button } from '@/shared/ui/primitives/button'

// The one "this failed to load" screen, the counterpart of EmptyState (no data)
// and the skeletons (loading). Always offers a retry.
const ErrorState = ({
  title = "Couldn't load this",
  text = 'Check your connection and try again.',
  onRetry,
}) => (
  <div
    role="alert"
    className="flex flex-col items-center gap-1 px-6 py-12 text-center"
  >
    <span className="mb-2 flex size-12 items-center justify-center rounded-full bg-[var(--expense-soft)] text-xl text-[var(--expense-color)]">
      <LuTriangleAlert aria-hidden="true" />
    </span>
    <p className="text-sm font-semibold">{title}</p>
    <p className="max-w-xs text-sm text-muted-foreground">{text}</p>
    {onRetry && (
      <Button size="sm" variant="outline" className="mt-4" onClick={onRetry}>
        <LuRefreshCw aria-hidden="true" /> Try again
      </Button>
    )}
  </div>
)

export default ErrorState
