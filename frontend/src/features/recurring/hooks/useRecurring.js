import { useCallback } from 'react'
import api from '../../../shared/utils/apiClient'
import { API_PATHS } from '../../../shared/utils/apiPaths'
import { invalidateDashboard } from '../../../shared/utils/dashboardCache'
import { act, notify } from '../../../shared/utils/notify'
import { useLoader } from '../../../shared/hooks/useLoader'

// Tell the user when the API created transactions that came due while away.
const announce = (created) => {
  if (created > 0) {
    invalidateDashboard()
    notify.success(
      `Added ${created} scheduled transaction${created === 1 ? '' : 's'}`
    )
  }
}

// Recurring rules. The API also creates any transactions that came due while the
// user was away; `created` reports how many so we can tell them.
export const useRecurring = () => {
  const { data, setData, loading, error, reload } = useLoader({
    initialData: [],
    cacheKey: 'recurring',
    failure: "Couldn't load recurring items",
    load: async () => {
      const res = await api.get(API_PATHS.RECURRING.LIST)
      announce(res.data?.created ?? 0)
      return res.data?.items ?? []
    },
  })

  // `optimistic` edits the list at once; a failure puts the old list back.
  const request = async (call, success, failure, optimistic) => {
    const before = data
    if (optimistic) setData(optimistic)
    const { ok, data: res } = await act(call, { success, failure })
    if (!ok && optimistic) setData(before)
    if (ok) {
      announce(res.data?.created ?? 0)
      await reload()
    }
    return ok
  }

  const create = (values) =>
    request(
      () => api.post(API_PATHS.RECURRING.CREATE, values),
      'Recurring item added',
      "Couldn't add the recurring item"
    )

  const update = (id, values, success = 'Recurring item updated') =>
    request(
      () => api.patch(API_PATHS.RECURRING.UPDATE(id), values),
      success,
      "Couldn't update the recurring item",
      (list) => list.map((r) => (r.id === id ? { ...r, ...values } : r))
    )

  const remove = (id) =>
    request(
      () => api.delete(API_PATHS.RECURRING.DELETE(id)),
      'Recurring item deleted',
      "Couldn't delete the recurring item",
      (list) => list.filter((r) => r.id !== id)
    )

  return {
    items: data,
    loading,
    error,
    fetchItems: useCallback(() => reload(), [reload]),
    create,
    update,
    remove,
  }
}
