import api from '@/shared/api/apiClient.js'
import { API_PATHS } from '@/shared/api/apiPaths.js'
import { getListCache, setListCache } from './dashboardCache'
import { userTimeZone } from '@/shared/utils/dateRange'

const LISTS = {
  income: {
    list: API_PATHS.INCOME.GET_ALL_INCOME,
    overview: API_PATHS.INCOME.INCOME_OVERVIEW,
  },
  expense: {
    list: API_PATHS.EXPENSE.GET_ALL_EXPENSE,
    overview: API_PATHS.EXPENSE.EXPENSE_OVERVIEW,
  },
}

// Warm the Income and Expense tabs while the user is on another page, so switching to
// them paints real data immediately (the pages read this cache; see useTransactions).
const prefetchLists = async () => {
  if (!navigator.onLine) return
  const tz = userTimeZone()
  await Promise.all(
    Object.entries(LISTS).map(async ([kind, paths]) => {
      if (getListCache(kind)) return // already visited or warmed
      try {
        const [list, overview] = await Promise.all([
          api.get(paths.list, { params: { page: 1, limit: 20 } }),
          api.get(paths.overview, { params: { days: 30, tz } }),
        ])
        // The user may have opened the tab meanwhile: never overwrite fresher data.
        if (getListCache(kind)) return
        setListCache(kind, {
          items: list.data?.data || [],
          pagination: list.data?.pagination ?? null,
          summary: list.data?.summary ?? null,
          overview: overview.data || [],
        })
      } catch {
        // Prefetching is best-effort; the page fetches normally when opened.
      }
    })
  )
}

export const prefetchWhenIdle = () => {
  const run = () => prefetchLists()
  if ('requestIdleCallback' in window)
    requestIdleCallback(run, { timeout: 4000 })
  else setTimeout(run, 2000)
}
