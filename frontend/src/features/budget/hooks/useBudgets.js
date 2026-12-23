import { useCallback } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api, API_PATHS } from '@/shared/api'
import { notify } from '@/shared/utils/notify.js'
import { keys, patchCache, useAction } from '@/shared/query'
import { userTimeZone } from '@/shared/utils/dateRange'
import { amountProblem } from '@/shared/utils/validation'

export const fetchBudgetList = async () => {
  const res = await api.get(API_PATHS.BUDGET.LIST, {
    params: { tz: userTimeZone() },
  })
  return res.data?.budgets ?? []
}

// Monthly category budgets with this month's spend (computed by the API in the
// user's timezone).
export const useBudgets = () => {
  const qc = useQueryClient()
  const act = useAction()
  const { data, isPending, error, refetch } = useQuery({
    queryKey: keys.budgets,
    queryFn: fetchBudgetList,
    meta: { failure: "Couldn't load budgets" },
  })

  const saveBudget = async ({ category, limit }) => {
    if (!String(category ?? '').trim()) {
      notify.error('Choose a category')
      return false
    }
    const limitIssue = amountProblem(limit, 'limit')
    if (limitIssue) {
      notify.error(limitIssue)
      return false
    }
    // An existing category's limit changes at once; a new one waits for its id.
    const key = String(category).trim().toLowerCase()
    const undo = patchCache(qc, keys.budgets, (list) =>
      list.map((b) =>
        b.category.toLowerCase() === key ? { ...b, limit: Number(limit) } : b
      )
    )
    const { ok } = await act(
      () =>
        api.put(
          API_PATHS.BUDGET.UPSERT,
          { category, limit },
          { params: { tz: userTimeZone() } }
        ),
      { success: 'Budget saved', failure: "Couldn't save budget" }
    )
    if (ok) await qc.invalidateQueries({ queryKey: keys.budgets })
    else undo()
    return ok
  }

  const removeBudget = async (id) => {
    const undo = patchCache(qc, keys.budgets, (list) =>
      list.filter((b) => b.id !== id)
    )
    const { ok } = await act(() => api.delete(API_PATHS.BUDGET.DELETE(id)), {
      success: 'Budget removed',
      failure: "Couldn't remove budget",
    })
    if (!ok) undo()
    return ok
  }

  return {
    budgets: data ?? [],
    loading: isPending,
    error: data === undefined ? error : null,
    fetchBudgets: useCallback(() => refetch(), [refetch]),
    saveBudget,
    removeBudget,
  }
}
