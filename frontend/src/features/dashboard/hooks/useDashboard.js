import { useQuery } from '@tanstack/react-query'
import { api, API_PATHS } from '@/shared/api'
import { keys } from '@/shared/query'
import { userTimeZone } from '@/shared/utils/dateRange'

// Dashboard aggregates. Stale after a minute and invalidated by any transaction
// change (invalidateTransactionData), so revisits paint the cached copy at once.
export const useDashboard = () => {
  const { data, isPending, error, refetch } = useQuery({
    queryKey: keys.dashboard,
    queryFn: async () => {
      // The server groups daily totals by the user's own calendar day.
      const res = await api.get(API_PATHS.DASHBOARD.GET_DATA, {
        params: { tz: userTimeZone() },
      })
      return res.data ?? null
    },
    meta: { failure: "Couldn't refresh the dashboard" },
  })
  return {
    dashboardData: data ?? null,
    loading: isPending,
    error: data == null ? error : null,
    fetchDashboardData: refetch,
  }
}
