import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query'
import { notify } from '@/shared/utils/notify.js'

// Query keys live in one place so invalidation is uniform.
export const keys = {
  categories: ['categories'],
  groups: ['groups'],
  group: (id) => ['groups', id],
  budgets: ['budgets'],
  goals: ['goals'],
  recurring: ['recurring'],
  dashboard: ['dashboard'],
  // Transactions screen: one entry per (filters, page), and the chart's daily totals.
  transactions: ['transactions'],
  txLists: ['transactions', 'list'],
  txList: (filters) => ['transactions', 'list', { filters }],
  txOverview: (range) => ['transactions', 'overview', range],
}

// Centralised feedback, so no hook needs its own try/catch + toast:
//  - a failed first load sets `error` (the page shows <ErrorState onRetry>);
//  - a failed refresh while data is on screen keeps the data and toasts
//    (skipped offline: the offline banner already says so);
//  - mutations toast `meta.success` / `meta.failure` (the failure text is a fallback
//    for errorMessage).
export const queryClient = new QueryClient({
  defaultOptions: {
    // apiClient already retries transient GET failures, so don't retry twice.
    queries: { staleTime: 60_000, gcTime: 30 * 60_000, retry: false },
  },
  queryCache: new QueryCache({
    onError: (error, query) => {
      console.error(query.meta?.failure ?? 'Request failed', error)
      if (query.state.data !== undefined && navigator.onLine !== false)
        notify.error(error, query.meta?.failure)
    },
  }),
  mutationCache: new MutationCache({
    onError: (error, _vars, _ctx, mutation) => {
      console.error(mutation.meta?.failure ?? 'Action failed', error)
      // `silent`: the caller reports (or recovers from) the failure itself.
      if (!mutation.meta?.silent) notify.error(error, mutation.meta?.failure)
    },
    onSuccess: (_data, _vars, _ctx, mutation) => {
      if (mutation.meta?.success) notify.success(mutation.meta.success)
    },
  }),
})

// Everything the signed-in user sees is stale (import finished, rename/merge rewrote
// past transactions...).
export const invalidateAll = () => queryClient.invalidateQueries()
// A transaction was added, edited or deleted: everything derived from them is stale.
export const invalidateTransactionData = () =>
  Promise.all(
    [keys.transactions, keys.dashboard, keys.groups, keys.budgets].map(
      (queryKey) => queryClient.invalidateQueries({ queryKey })
    )
  )
// Account switch or sign-out: drop every cached copy.
export const resetClientData = () => queryClient.clear()
