import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api, API_PATHS } from '@/shared/api'
import { keys, useAction } from '@/shared/query'
import { notify } from '@/shared/utils/notify.js'
import { userTimeZone } from '@/shared/utils/dateRange'
import { amountProblem } from '@/shared/utils/validation'

// The spending period and what can be spent today (computed by the API in the user's
// timezone). `data.configured` is false until a budget is set.
export const useAllowance = () => {
  const qc = useQueryClient()
  const act = useAction()
  const params = { tz: userTimeZone() }
  const { data, isPending, error, refetch } = useQuery({
    queryKey: keys.allowance,
    queryFn: async () => (await api.get(API_PATHS.ALLOWANCE, { params })).data,
    meta: { failure: "Couldn't load your budget" },
  })

  const save = async ({ amount, startDate, endDate }) => {
    const problem =
      amountProblem(amount, 'budget') ||
      (!startDate || !endDate ? 'Choose both dates' : null) ||
      (endDate < startDate
        ? 'The end date must be on or after the start'
        : null)
    if (problem) {
      notify.error(problem)
      return false
    }
    const { ok, data: saved } = await act(
      () =>
        api.put(
          API_PATHS.ALLOWANCE,
          { amount, startDate, endDate },
          { params }
        ),
      { success: 'Budget saved', failure: "Couldn't save the budget" }
    )
    if (ok) qc.setQueryData(keys.allowance, saved)
    return ok
  }

  const clear = async () => {
    const { ok } = await act(() => api.delete(API_PATHS.ALLOWANCE), {
      success: 'Budget removed',
      failure: "Couldn't remove the budget",
    })
    if (ok) qc.setQueryData(keys.allowance, { configured: false })
    return ok
  }

  return {
    allowance: data ?? null,
    loading: isPending,
    error: data === undefined ? error : null,
    refetch,
    save,
    clear,
  }
}
