import { useCallback, useState } from 'react'
import { api, API_PATHS } from '@/shared/api'
import { useLoader } from '@/shared/hooks/useLoader.js'
import { mergeTransactions } from '../utils'

const PAGE = 100

// One trip or group: its totals plus every tagged income and expense (newest first).
export const useGroupDetail = (id) => {
  const [missing, setMissing] = useState(false)
  const { data, setData, loading, error, reload } = useLoader({
    initialData: null,
    failure: "Couldn't load this trip or group",
    load: async () => {
      const params = { groupId: id, limit: PAGE }
      try {
        const [group, expenses, incomes] = await Promise.all([
          api.get(API_PATHS.GROUP.GET(id)),
          api.get(API_PATHS.EXPENSE.GET_ALL_EXPENSE, { params }),
          api.get(API_PATHS.INCOME.GET_ALL_INCOME, { params }),
        ])
        setMissing(false)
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
      } catch (e) {
        if (e.response?.status === 404) setMissing(true)
        throw e
      }
    },
  })
  const refresh = useCallback(() => reload(), [reload])
  // Hide a deleted row at once (Undo or a failure reloads it).
  const hideItem = (itemId) =>
    setData(
      (d) =>
        d && {
          ...d,
          items: d.items.filter((i) => i.id !== itemId),
          total: Math.max(0, d.total - 1),
        }
    )
  return { data, loading, error, missing, refresh, hideItem }
}
