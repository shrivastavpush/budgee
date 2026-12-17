import { queryClient } from '@/shared/query'
import {
  listQuery,
  overviewQuery,
  overviewRange,
} from '@/features/transactions/queries'

// Warm the Transactions tab while the user is on another page, so switching to it
// paints real data immediately (same query keys the page uses with no filters).
const prefetch = () => {
  if (!navigator.onLine) return
  // Best-effort: prefetchQuery never throws, and the page fetches normally when opened.
  queryClient.prefetchQuery(listQuery({}, 1))
  queryClient.prefetchQuery(overviewQuery(overviewRange({})))
}

export const prefetchWhenIdle = () => {
  if ('requestIdleCallback' in window)
    requestIdleCallback(prefetch, { timeout: 4000 })
  else setTimeout(prefetch, 2000)
}
