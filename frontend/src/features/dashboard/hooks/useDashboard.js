import { useState, useCallback } from 'react'
import axiosInstance from '../../../shared/utils/axiosInstance'
import { API_PATHS } from '../../../shared/utils/apiPaths'
import toast from 'react-hot-toast'
import {
  getDashboardCache,
  isDashboardFresh,
  setDashboardCache,
} from '../../../shared/utils/dashboardCache'

export const useDashboard = () => {
  const [dashboardData, setDashboardData] = useState(getDashboardCache)
  const [loading, setLoading] = useState(() => !getDashboardCache())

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
      }
    } catch (error) {
      console.error('Error fetching dashboard data:', error)
      toast.error('Failed to load dashboard data')
    } finally {
      setLoading(false)
    }
  }, [])

  return {
    dashboardData,
    loading,
    fetchDashboardData,
  }
}
