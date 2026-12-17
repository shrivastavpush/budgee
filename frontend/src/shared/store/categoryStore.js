import { useQuery } from '@tanstack/react-query'
import api from '@/shared/api/apiClient.js'
import { API_PATHS } from '@/shared/api/apiPaths.js'
import { keys, queryClient } from '@/shared/query'

// One cached copy of the user's categories, shared by the Categories page, the
// transaction form, the list filters and every icon. Loaded on first use.
const EMPTY = { items: [], byKey: new Map(), byType: new Map(), loaded: false }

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

export const categoriesQuery = {
  queryKey: keys.categories,
  queryFn: async () => {
    const res = await api.get(API_PATHS.CATEGORY.LIST)
    return res.data?.items ?? []
  },
  staleTime: 5 * 60_000,
  meta: { failure: "Couldn't load categories" },
}

// Quiet refresh: a new name on a transaction becomes a category.
export const refreshCategories = () =>
  queryClient.invalidateQueries({ queryKey: keys.categories })

export const useCategoryState = () =>
  useQuery({ ...categoriesQuery, select: build }).data ?? EMPTY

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
