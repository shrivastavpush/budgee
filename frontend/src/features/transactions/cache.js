import { keys } from '@/shared/query'

// Filters that narrow the list (the type switch and sort don't hide rows by themselves).
export const narrowing = (filters) =>
  Object.entries(filters).some(
    ([k, v]) => k !== 'type' && !(k === 'sort' && v === 'newest')
  )

/**
 * Edit every cached page of the transactions list at once (optimistic updates).
 * `update(data, { filters, page })` returns the new page data, or the same object to
 * leave it. Returns a function that puts every page back as it was.
 */
export const patchLists = (qc, update) => {
  const before = qc.getQueriesData({ queryKey: keys.txLists })
  before.forEach(([key, data]) => {
    if (data) qc.setQueryData(key, update(data, key[2]))
  })
  return () => before.forEach(([key, data]) => qc.setQueryData(key, data))
}
