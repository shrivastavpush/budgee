// In-memory dashboard snapshot so navigating back doesn't refetch/flicker.
// Invalidated on any add/edit/delete and on user change.
const TTL_MS = 60_000
let data = null
let at = 0

export const getDashboardCache = () => data
export const isDashboardFresh = () => data !== null && Date.now() - at < TTL_MS
export const setDashboardCache = (d) => {
  data = d
  at = Date.now()
}
export const invalidateDashboard = () => {
  at = 0
}
// Last list/overview per kind ('income' | 'expense'): shown instantly when a tab
// is revisited while fresh data loads behind it (stale-while-revalidate).
const lists = new Map()
export const getListCache = (kind) => lists.get(kind) ?? null
export const setListCache = (kind, snapshot) => lists.set(kind, snapshot)

export const clearDashboardCache = () => {
  data = null
  at = 0
  lists.clear()
}
