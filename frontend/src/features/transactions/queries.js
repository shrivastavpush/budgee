import { api, API_PATHS } from '@/shared/api'
import { keys } from '@/shared/query'
import { userTimeZone } from '@/shared/utils/dateRange'

export const PAGE_SIZE = 50
export const OVERVIEW_DAYS = 30

// The combined list for a filter set, loaded in pages with a keyset cursor (the
// server's `nextCursor`), so rows added or removed while scrolling never shift a page.
// Each page also carries the totals for the whole match.
export const listQuery = (filters) => ({
  queryKey: keys.txList(filters),
  initialPageParam: undefined,
  queryFn: async ({ pageParam }) => {
    const res = await api.get(API_PATHS.TRANSACTION.LIST, {
      params: {
        limit: PAGE_SIZE,
        ...filters,
        ...(pageParam && { cursor: pageParam }),
      },
    })
    return {
      items: res.data?.data || [],
      total: res.data?.pagination?.total ?? 0,
      summary: res.data?.summary ?? null,
      nextCursor: res.data?.nextCursor ?? null,
    }
  },
  getNextPageParam: (last) => last.nextCursor ?? undefined,
  meta: { failure: "Couldn't refresh transactions" },
})

// Daily totals for the chart: a chosen range, else the rolling window.
export const overviewRange = (filters) =>
  filters.from && filters.to
    ? { from: filters.from, to: filters.to }
    : { days: OVERVIEW_DAYS }

export const overviewQuery = (range) => ({
  // Days are bucketed in the user's own timezone, like the dashboard.
  queryKey: keys.txOverview({ ...range, tz: userTimeZone() }),
  queryFn: async () => {
    const res = await api.get(API_PATHS.TRANSACTION.OVERVIEW, {
      params: { ...range, tz: userTimeZone() },
    })
    return res.data || []
  },
  meta: { failure: "Couldn't load the transactions chart" },
})

// Is there already an entry with this name, amount and day (anywhere in the history)?
// Best-effort: offline, slow or failing answers "no" so adding is never blocked.
export const hasDuplicate = async (kind, { name, amount, date }) => {
  try {
    const res = await api.get(API_PATHS.TRANSACTION.LIST, {
      params: {
        type: kind,
        category: String(name).trim(),
        min: Number(amount),
        max: Number(amount),
        from: date,
        to: date,
        limit: 1,
      },
      timeout: 2500,
    })
    return (res.data?.pagination?.total ?? 0) > 0
  } catch {
    return false
  }
}
