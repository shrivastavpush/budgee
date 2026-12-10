import { useEffect, useSyncExternalStore } from 'react'
import api from '@/shared/api/apiClient.js'
import { API_PATHS } from '@/shared/api/apiPaths.js'

// One in-memory copy of the user's categories, shared by the Categories page,
// the transaction form, the list filters and every icon. Loaded on first use.
const EMPTY = { items: [], byKey: new Map(), byType: new Map(), loaded: false }
let state = EMPTY
let inflight = null
const listeners = new Set()

const publish = (next) => {
  state = next
  listeners.forEach((l) => l())
}

const build = (items) => {
  const byKey = new Map()
  const byType = new Map()
  // Expense wins when an income source and an expense category share a name.
  ;[...items]
    .sort((a, b) => (a.type === b.type ? 0 : a.type === 'expense' ? 1 : -1))
    .forEach((c) => byKey.set(c.name.toLowerCase(), c))
  items.forEach((c) => byType.set(`${c.type}|${c.name.toLowerCase()}`, c))
  return { items, byKey, byType, loaded: true }
}

export const setCategories = (items) => publish(build(items))
export const clearCategories = () => {
  inflight = null
  publish(EMPTY)
}

// Quiet refresh: the callers that need the list never block or toast on it.
export const refreshCategories = () => {
  inflight ??= api
    .get(API_PATHS.CATEGORY.LIST)
    .then((res) => setCategories(res.data?.items ?? []))
    .catch((e) => console.error('Failed to load categories', e))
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

export const useCategoryState = () => {
  const s = useSyncExternalStore(subscribe, getState)
  useEffect(() => {
    if (!s.loaded) refreshCategories()
  }, [s.loaded])
  return s
}

// Names of one type, for pickers and filters.
export const useCategoryNames = (type) =>
  useCategoryState()
    .items.filter((c) => c.type === type)
    .map((c) => c.name)

// The category (colour, icon) behind a name, if the user has one. With a type, an
// income source and an expense category of the same name stay distinct.
export const useCategoryLook = (name, type) => {
  const { byKey, byType } = useCategoryState()
  const key = String(name ?? '').toLowerCase()
  return (type ? byType.get(`${type}|${key}`) : byKey.get(key)) ?? null
}
