import { queryClient } from '@/shared/query'
import { listQuery, overviewQuery, overviewRange } from './queries'

// Warm the Transactions tab while the user is on another page, so switching to it
// paints real data immediately (same query keys the page uses with no filters).
const prefetch = () => {
  if (!navigator.onLine) return
  // Don't spend data or bandwidth on a guess when the user asked to save it.
  const c = navigator.connection
  if (c?.saveData || /(^|-)2g$/.test(c?.effectiveType ?? '')) return
  // Best-effort: prefetchQuery never throws, and the page fetches normally when opened.
  queryClient.prefetchInfiniteQuery({ ...listQuery({}), pages: 1 })
  queryClient.prefetchQuery(overviewQuery(overviewRange({})))
}

export const prefetchWhenIdle = () => {
  if ('requestIdleCallback' in window)
    requestIdleCallback(prefetch, { timeout: 4000 })
  else setTimeout(prefetch, 2000)
}
