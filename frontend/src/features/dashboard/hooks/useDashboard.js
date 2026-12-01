import { useState, useCallback } from 'react'
import axiosInstance from '../../../shared/utils/axiosInstance'
import { API_PATHS } from '../../../shared/utils/apiPaths'
import { notify } from '../../../shared/utils/notify'
import {
  getDashboardCache,
  isDashboardFresh,
  setDashboardCache,
} from '../../../shared/utils/dashboardCache'

export const useDashboard = () => {
  const [dashboardData, setDashboardData] = useState(getDashboardCache)
  const [loading, setLoading] = useState(() => !getDashboardCache())
  const [error, setError] = useState(null)

  const fetchDashboardData = useCallback(async () => {
    if (isDashboardFresh()) return
    try {
      // The server groups daily totals by the user's own calendar day.
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone
      const response = await axiosInstance.get(API_PATHS.DASHBOARD.GET_DATA, {
        params: { tz },
      })
      if (response.data) {
        setDashboardCache(response.data)
        setDashboardData(response.data)
        setError(null)
      }
    } catch (e) {
      console.error('Error fetching dashboard data:', e)
      // With a snapshot on screen keep it and tell the user; otherwise the page
      // shows the standard error state.
      if (getDashboardCache()) notify.error(e, "Couldn't refresh the dashboard")
      else setError(e)
    } finally {
      setLoading(false)
    }
  }, [])

  return {
    dashboardData,
    loading,
    error,
    fetchDashboardData,
  }
}
