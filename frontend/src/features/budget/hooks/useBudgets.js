import { useCallback } from 'react'
import axiosInstance from '../../../shared/utils/axiosInstance'
import { API_PATHS } from '../../../shared/utils/apiPaths'
import { act, notify } from '../../../shared/utils/notify'
import { useLoader } from '../../../shared/hooks/useLoader'

const timeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone

// Monthly category budgets with this month's spend (computed by the API in the
// user's timezone).
export const useBudgets = () => {
  const { data, setData, loading, error, reload } = useLoader({
    initialData: [],
    failure: "Couldn't load budgets",
    load: async () => {
      const res = await axiosInstance.get(API_PATHS.BUDGET.LIST, {
        params: { tz: timeZone() },
      })
      return res.data?.budgets ?? []
    },
  })

  const saveBudget = async ({ category, limit }) => {
    if (!String(category ?? '').trim()) {
      notify.error('Category is required')
      return false
    }
    if (!Number(limit) || Number(limit) <= 0) {
      notify.error('Limit must be a number greater than 0')
      return false
    }
    const { ok } = await act(
      () =>
        axiosInstance.put(
          API_PATHS.BUDGET.UPSERT,
          { category, limit },
          { params: { tz: timeZone() } }
        ),
      { success: 'Budget saved', failure: "Couldn't save the budget" }
    )
    if (ok) await reload()
    return ok
  }

  const removeBudget = async (id) => {
    const snapshot = data
    setData((prev) => prev.filter((b) => b.id !== id)) // optimistic
    const { ok } = await act(
      () => axiosInstance.delete(API_PATHS.BUDGET.DELETE(id)),
      { success: 'Budget removed', failure: "Couldn't remove the budget" }
    )
    if (!ok) setData(snapshot)
    return ok
  }

  return {
    budgets: data,
    loading,
    error,
    fetchBudgets: useCallback(() => reload(), [reload]),
    saveBudget,
    removeBudget,
  }
}
