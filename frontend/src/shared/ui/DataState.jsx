import { errorMessage } from '@/shared/api'
import { Card } from '@/shared/ui/primitives/card'
import EmptyState from './EmptyState'
import ErrorState from './ErrorState'

// The loading / failed / empty switch every list screen needs, in one place:
//   loading   -> `skeleton`
//   error     -> an error card with Try again (only when there is nothing to show yet)
//   empty     -> an empty card from `emptyProps` ({ icon, title, text, action })
//   otherwise -> children
const DataState = ({
  loading,
  skeleton,
  error,
  hasData,
  onRetry,
  errorTitle,
  empty,
  emptyProps,
  children,
}) => {
  if (loading) return skeleton
  if (error && !hasData) {
    return (
      <Card data-card>
        <ErrorState
          title={errorTitle}
          text={errorMessage(error)}
          onRetry={onRetry}
        />
      </Card>
    )
  }
  if (empty && emptyProps) {
    return (
      <Card data-card>
        <EmptyState {...emptyProps} />
      </Card>
    )
  }
  return children
}

export default DataState
