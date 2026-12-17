import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api, API_PATHS } from '@/shared/api'
import { groupsQuery } from '@/shared/store'
import { keys, useAction } from '@/shared/query'

// The user's trips and groups with their totals, from the shared query cache (the
// transaction form's picker reads the same copy).
export const useGroups = () => {
  const qc = useQueryClient()
  const act = useAction()
  const { data, isPending, error, refetch } = useQuery(groupsQuery)

  const run = async (call, success, failure) => {
    const { ok, data: result } = await act(call, { success, failure })
    if (ok) {
      // The dashboard shows the latest groups.
      qc.invalidateQueries({ queryKey: keys.dashboard })
      await qc.invalidateQueries({ queryKey: keys.groups })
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
    items: data ?? [],
    loading: isPending,
    error: data === undefined ? error : null,
    fetchGroups: refetch,
    create,
    update,
    remove,
  }
}
