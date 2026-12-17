import { useQuery } from '@tanstack/react-query'
import api from '../api/apiClient'
import { API_PATHS } from '../api/apiPaths'
import { keys } from '@/shared/query'

// The user's trips and groups with their totals, shared by the Groups pages, the
// transaction form's picker and the dashboard. Loaded on first use.
export const groupsQuery = {
  queryKey: keys.groups,
  queryFn: async () => {
    const res = await api.get(API_PATHS.GROUP.LIST)
    return res.data?.items ?? []
  },
  meta: { failure: "Couldn't load your trips and groups" },
}

const NONE = []
export const useGroupList = () => useQuery(groupsQuery).data ?? NONE
