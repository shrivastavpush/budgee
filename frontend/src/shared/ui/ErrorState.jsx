import { IconRefresh, IconWarning } from '@/shared/utils/icons'
import { Button } from '@/shared/ui/primitives/button'
import EmptyState from './EmptyState'

// The one "this failed to load" view, the counterpart of EmptyState (no data) and the
// skeletons (loading): same layout, warning colours, and always a way to retry.
const ErrorState = ({
  title = "We couldn't load this",
  text = 'Something got in the way. Check your connection and try again.',
  onRetry,
}) => (
  <div role="alert">
    <EmptyState
      tone="danger"
      icon={IconWarning}
      title={title}
      text={text}
      action={
        onRetry && (
          <Button size="sm" variant="outline" onClick={onRetry}>
            <IconRefresh aria-hidden="true" /> Try again
          </Button>
        )
      }
    />
  </div>
)

export default ErrorState
