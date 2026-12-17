import { useCallback } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api, API_PATHS } from '@/shared/api'
import { categoriesQuery } from '@/shared/store'
import { invalidateAll, keys, patchCache, useAction } from '@/shared/query'

// Manage the user's categories. The list lives in the shared query cache, so pickers,
// filters and icons elsewhere update at once.
export const useCategories = () => {
  const qc = useQueryClient()
  const act = useAction()
  const { data, isPending, error, refetch } = useQuery(categoriesQuery)

  // Renames and merges rewrite past transactions, so every cached screen is stale.
  // `optimistic` edits the list at once; a failure puts the old list back.
  const run = async (
    call,
    success,
    failure,
    { staleData = false, optimistic } = {}
  ) => {
    const undo = optimistic && patchCache(qc, keys.categories, optimistic)
    const { ok } = await act(call, { success, failure })
    if (!ok) undo?.()
    else if (staleData) await invalidateAll()
    else await qc.invalidateQueries({ queryKey: keys.categories })
    return ok
  }

  const create = (values) => {
    const label = values.type === 'income' ? 'source' : 'category'
    const title = `${label[0].toUpperCase()}${label.slice(1)}`
    return run(
      () => api.post(API_PATHS.CATEGORY.CREATE, values),
      `${title} added`,
      `Couldn't add the ${label}`
    )
  }

  const update = (id, values, { renamed = false } = {}) =>
    run(
      () => api.patch(API_PATHS.CATEGORY.UPDATE(id), values),
      'Category updated',
      "Couldn't update the category",
      {
        staleData: renamed,
        optimistic: (list) =>
          list.map((c) => (c.id === id ? { ...c, ...values } : c)),
      }
    )

  const merge = (id, into) =>
    run(
      () => api.post(API_PATHS.CATEGORY.MERGE(id), { into }),
      'Categories merged',
      "Couldn't merge the categories",
      { staleData: true }
    )

  const remove = (id) =>
    run(
      () => api.delete(API_PATHS.CATEGORY.DELETE(id)),
      'Category deleted',
      "Couldn't delete the category",
      { optimistic: (list) => list.filter((c) => c.id !== id) }
    )

  return {
    items: data ?? [],
    loading: isPending,
    error: data === undefined ? error : null,
    fetchCategories: useCallback(() => refetch(), [refetch]),
    create,
    update,
    merge,
    remove,
  }
}
