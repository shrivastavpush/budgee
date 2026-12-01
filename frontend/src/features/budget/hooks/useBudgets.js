import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import axiosInstance from '../../../shared/utils/axiosInstance'
import { API_PATHS } from '../../../shared/utils/apiPaths'

// Monthly category budgets with this month's spend (computed by the API in the
// user's timezone).
export const useBudgets = () => {
  const [budgets, setBudgets] = useState([])
  const [loading, setLoading] = useState(true)

  const fetchBudgets = useCallback(async () => {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone
      const res = await axiosInstance.get(API_PATHS.BUDGET.LIST, {
        params: { tz },
      })
      setBudgets(res.data?.budgets ?? [])
    } catch (error) {
      console.error('Failed to fetch budgets', error)
      toast.error('Failed to load budgets')
    } finally {
      setLoading(false)
    }
  }, [])

  const saveBudget = async ({ category, limit }) => {
    if (!String(category ?? '').trim()) {
      toast.error('Category is required')
      return false
    }
    if (!Number(limit) || Number(limit) <= 0) {
      toast.error('Limit must be a number greater than 0')
      return false
    }
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone
      await axiosInstance.put(
        API_PATHS.BUDGET.UPSERT,
        { category, limit },
        { params: { tz } }
      )
      toast.success('Budget saved')
      await fetchBudgets()
      return true
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error saving budget')
      return false
    }
  }

  const removeBudget = async (id) => {
    const snapshot = budgets
    setBudgets((prev) => prev.filter((b) => b.id !== id)) // optimistic
    try {
      await axiosInstance.delete(API_PATHS.BUDGET.DELETE(id))
      toast.success('Budget removed')
      return true
    } catch {
      setBudgets(snapshot)
      toast.error('Failed to remove budget')
      return false
    }
  }

  return { budgets, loading, fetchBudgets, saveBudget, removeBudget }
}
