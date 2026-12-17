import { keys } from '@/shared/query'

// Filters that narrow the list (the type switch and sort don't hide rows by themselves).
export const narrowing = (filters) =>
  Object.entries(filters).some(
    ([k, v]) => k !== 'type' && !(k === 'sort' && v === 'newest')
  )

// Helpers for `update` callbacks below; `data` is { pages: [{ items, ... }] }.
export const mapItems = (data, fn) => ({
  ...data,
  pages: data.pages.map((p) => ({ ...p, items: fn(p.items) })),
})
export const prependItem = (data, row) => ({
  ...data,
  pages: data.pages.map((p, i) =>
    i === 0 ? { ...p, items: [row, ...p.items] } : p
  ),
})

/**
 * Edit every cached list (one per filter set) at once, for optimistic updates.
 * `update(data, { filters })` returns the new data, or the same object to leave it.
 * Returns a function that puts every list back as it was.
 */
export const patchLists = (qc, update) => {
  const before = qc.getQueriesData({ queryKey: keys.txLists })
  before.forEach(([key, data]) => {
    if (data) qc.setQueryData(key, update(data, key[2]))
  })
  return () => before.forEach(([key, data]) => qc.setQueryData(key, data))
}
