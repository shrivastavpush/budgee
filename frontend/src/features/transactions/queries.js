import { api, API_PATHS } from '@/shared/api'
import { keys } from '@/shared/query'
import { userTimeZone } from '@/shared/utils/dateRange'

export const PAGE_SIZE = 20
export const OVERVIEW_DAYS = 30

// One page of the combined list for a filter set, plus totals for the whole match.
export const listQuery = (filters, page) => ({
  queryKey: keys.txList(filters, page),
  queryFn: async () => {
    const res = await api.get(API_PATHS.TRANSACTION.LIST, {
      params: { page, limit: PAGE_SIZE, ...filters },
    })
    return {
      items: res.data?.data || [],
      pagination: res.data?.pagination ?? null,
      summary: res.data?.summary ?? null,
    }
  },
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
