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
export const clearDashboardCache = () => {
  data = null
  at = 0
}
