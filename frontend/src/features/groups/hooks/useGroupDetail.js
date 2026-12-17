import { useCallback } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api, API_PATHS } from '@/shared/api'
import { keys } from '@/shared/query'
import { mergeTransactions } from '../utils'

const PAGE = 100

// One trip or group: its totals plus every tagged income and expense (newest first).
// Cached under ['groups', id], so it's refreshed with the list.
export const useGroupDetail = (id) => {
  const qc = useQueryClient()
  const key = keys.group(id)
  const { data, isPending, error, refetch } = useQuery({
    queryKey: key,
    queryFn: async () => {
      const params = { groupId: id, limit: PAGE }
      const [group, expenses, incomes] = await Promise.all([
        api.get(API_PATHS.GROUP.GET(id)),
        api.get(API_PATHS.EXPENSE.GET_ALL_EXPENSE, { params }),
        api.get(API_PATHS.INCOME.GET_ALL_INCOME, { params }),
      ])
      return {
        group: group.data,
        items: mergeTransactions(
          expenses.data?.data ?? [],
          incomes.data?.data ?? []
        ),
        total:
          (expenses.data?.pagination?.total ?? 0) +
          (incomes.data?.pagination?.total ?? 0),
      }
    },
    meta: { failure: "Couldn't load this trip or group" },
  })
  const missing = error?.response?.status === 404
  const refresh = useCallback(() => refetch(), [refetch])
  // Hide a deleted row at once (Undo or a failure reloads it).
  const hideItem = (itemId) =>
    qc.setQueryData(
      key,
      (d) =>
        d && {
          ...d,
          items: d.items.filter((i) => i.id !== itemId),
          total: Math.max(0, d.total - 1),
        }
    )
  return {
    data: data ?? null,
    loading: isPending,
    error: data === undefined ? error : null,
    missing,
    refresh,
    hideItem,
  }
}
