import { useCallback } from 'react'
import axiosInstance from '../../../shared/utils/axiosInstance'
import { API_PATHS } from '../../../shared/utils/apiPaths'
import { clearDashboardCache } from '../../../shared/utils/dashboardCache'
import { act } from '../../../shared/utils/notify'
import { setCategories } from '../../../shared/utils/categoryStore'
import { useLoader } from '../../../shared/hooks/useLoader'

// Manage the user's categories. The list also feeds the shared store, so pickers,
// filters and icons elsewhere update at once.
export const useCategories = () => {
  const { data, loading, error, reload } = useLoader({
    initialData: [],
    failure: "Couldn't load categories",
    load: async () => {
      const res = await axiosInstance.get(API_PATHS.CATEGORY.LIST)
      const items = res.data?.items ?? []
      setCategories(items)
      return items
    },
  })

  // Renames and merges rewrite past transactions, so cached screens are stale.
  const run = async (call, success, failure, { staleData = false } = {}) => {
    const { ok } = await act(call, { success, failure })
    if (ok) {
      if (staleData) clearDashboardCache()
      await reload()
    }
    return ok
  }

  const create = (values) =>
    run(
      () => axiosInstance.post(API_PATHS.CATEGORY.CREATE, values),
      'Category added',
      "Couldn't add the category"
    )

  const update = (id, values, { renamed = false } = {}) =>
    run(
      () => axiosInstance.patch(API_PATHS.CATEGORY.UPDATE(id), values),
      'Category updated',
      "Couldn't update the category",
      { staleData: renamed }
    )

  const merge = (id, into) =>
    run(
      () => axiosInstance.post(API_PATHS.CATEGORY.MERGE(id), { into }),
      'Categories merged',
      "Couldn't merge the categories",
      { staleData: true }
    )

  const remove = (id) =>
    run(
      () => axiosInstance.delete(API_PATHS.CATEGORY.DELETE(id)),
      'Category deleted',
      "Couldn't delete the category"
    )

  return {
    items: data,
    loading,
    error,
    fetchCategories: useCallback(() => reload(), [reload]),
    create,
    update,
    merge,
    remove,
  }
}
