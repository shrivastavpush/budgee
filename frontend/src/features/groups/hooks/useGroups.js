import { api, API_PATHS } from '@/shared/api'
import { clearDashboardCache, setGroups } from '@/shared/store'
import { act } from '@/shared/utils/notify.js'
import { useLoader } from '@/shared/hooks/useLoader.js'

// The user's trips and groups with their totals. Also feeds the shared store, so the
// transaction form's picker updates at once.
export const useGroups = () => {
  const { data, loading, error, reload } = useLoader({
    initialData: [],
    cacheKey: 'groups',
    failure: "Couldn't load your trips and groups",
    load: async () => {
      const res = await api.get(API_PATHS.GROUP.LIST)
      const items = res.data?.items ?? []
      setGroups(items)
      return items
    },
  })

  const run = async (call, success, failure) => {
    const { ok, data: result } = await act(call, { success, failure })
    if (ok) {
      clearDashboardCache() // the dashboard shows the latest groups
      await reload()
    }
    return ok ? (result ?? true) : false
  }

  const create = (values, { quietSuccess = false } = {}) =>
    run(
      () => api.post(API_PATHS.GROUP.CREATE, values),
      quietSuccess ? undefined : 'Created',
      `Couldn't create the ${values.kind || 'trip or group'}`
    )
  const update = (id, values) =>
    run(
      () => api.patch(API_PATHS.GROUP.UPDATE(id), values),
      'Saved',
      "Couldn't save the changes"
    )
  const remove = (id) =>
    run(
      () => api.delete(API_PATHS.GROUP.DELETE(id)),
      'Trip deleted. Its transactions were kept',
      "Couldn't delete the trip or group"
    )

  return {
    items: data,
    loading,
    error,
    fetchGroups: reload,
    create,
    update,
    remove,
  }
}
