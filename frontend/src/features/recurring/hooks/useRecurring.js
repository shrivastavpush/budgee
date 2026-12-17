import { useCallback } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api, API_PATHS } from '@/shared/api'
import {
  invalidateTransactionData,
  keys,
  patchCache,
  useAction,
} from '@/shared/query'
import { notify } from '@/shared/utils/notify.js'
import { pluralize } from '@/shared/utils/plural.js'

// Tell the user when the API created transactions that came due while away.
const announce = (created) => {
  if (created > 0) {
    invalidateTransactionData()
    notify.success(`Added ${pluralize(created, 'scheduled transaction')}`)
  }
}

// Recurring rules. The API also creates any transactions that came due while the
// user was away; `created` reports how many so we can tell them.
export const useRecurring = () => {
  const qc = useQueryClient()
  const act = useAction()
  const { data, isPending, error, refetch } = useQuery({
    queryKey: keys.recurring,
    queryFn: async () => {
      const res = await api.get(API_PATHS.RECURRING.LIST)
      announce(res.data?.created ?? 0)
      return res.data?.items ?? []
    },
    meta: { failure: "Couldn't load recurring items" },
  })

  // `optimistic` edits the list at once; a failure puts the old list back.
  const request = async (call, success, failure, optimistic) => {
    const undo = optimistic && patchCache(qc, keys.recurring, optimistic)
    const { ok, data: res } = await act(call, { success, failure })
    if (!ok) undo?.()
    else {
      announce(res.data?.created ?? 0)
      await qc.invalidateQueries({ queryKey: keys.recurring })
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
    items: data ?? [],
    loading: isPending,
    error: data === undefined ? error : null,
    fetchItems: useCallback(() => refetch(), [refetch]),
    create,
    update,
    remove,
  }
}
