import { useEffect, useSyncExternalStore } from 'react'
import api from '../api/apiClient'
import { API_PATHS } from '../api/apiPaths'

// One in-memory copy of the user's trips and groups, shared by the Groups pages, the
// transaction form's picker and the dashboard. Loaded on first use.
const EMPTY = { items: [], loaded: false }
let state = EMPTY
let inflight = null
const listeners = new Set()

const publish = (next) => {
  state = next
  listeners.forEach((l) => l())
}

export const setGroups = (items) => publish({ items, loaded: true })
export const clearGroups = () => {
  inflight = null
  publish(EMPTY)
}

// Quiet refresh: pickers never block or toast on it.
export const refreshGroups = () => {
  inflight ??= api
    .get(API_PATHS.GROUP.LIST)
    .then((res) => setGroups(res.data?.items ?? []))
    .catch((e) => console.error('Failed to load groups', e))
    .finally(() => {
      inflight = null
    })
  return inflight
}

const subscribe = (l) => {
  listeners.add(l)
  return () => listeners.delete(l)
}
const getState = () => state

export const useGroupList = () => {
  const s = useSyncExternalStore(subscribe, getState)
  useEffect(() => {
    if (!s.loaded) refreshGroups()
  }, [s.loaded])
  return s.items
}
