import { useCallback } from 'react'
import api from '../../../shared/utils/apiClient'
import { API_PATHS } from '../../../shared/utils/apiPaths'
import { act, notify } from '../../../shared/utils/notify'
import { useLoader } from '../../../shared/hooks/useLoader'
import { userTimeZone } from '@/shared/utils/dateRange'
import { amountProblem } from '@/shared/utils/validation'

// Monthly category budgets with this month's spend (computed by the API in the
// user's timezone).
export const useBudgets = () => {
  const { data, setData, loading, error, reload } = useLoader({
    initialData: [],
    cacheKey: 'budgets',
    failure: "Couldn't load budgets",
    load: async () => {
      const res = await api.get(API_PATHS.BUDGET.LIST, {
        params: { tz: userTimeZone() },
      })
      return res.data?.budgets ?? []
    },
  })

  const saveBudget = async ({ category, limit }) => {
    if (!String(category ?? '').trim()) {
      notify.error('Please choose a category')
      return false
    }
    const limitIssue = amountProblem(limit, 'limit')
    if (limitIssue) {
      notify.error(limitIssue)
      return false
    }
    // An existing category's limit changes at once; a new one waits for its id.
    const before = data
    const key = String(category).trim().toLowerCase()
    if (data.some((b) => b.category.toLowerCase() === key)) {
      setData((prev) =>
        prev.map((b) =>
          b.category.toLowerCase() === key ? { ...b, limit: Number(limit) } : b
        )
      )
    }
    const { ok } = await act(
      () =>
        api.put(
          API_PATHS.BUDGET.UPSERT,
          { category, limit },
          { params: { tz: userTimeZone() } }
        ),
      { success: 'Budget saved', failure: "Couldn't save budget" }
    )
    if (ok) await reload()
    else setData(before)
    return ok
  }

  const removeBudget = async (id) => {
    const snapshot = data
    setData((prev) => prev.filter((b) => b.id !== id)) // optimistic
    const { ok } = await act(() => api.delete(API_PATHS.BUDGET.DELETE(id)), {
      success: 'Budget removed',
      failure: "Couldn't remove budget",
    })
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
