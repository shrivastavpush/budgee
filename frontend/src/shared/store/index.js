// Public surface of the client-side data module: shared caches, the offline outbox
// and the transaction event bus.
export {
  clearCategories,
  refreshCategories,
  setCategories,
  useCategoryLook,
  useCategoryNames,
  useCategoryState,
} from './categoryStore'
export {
  clearDashboardCache,
  getDashboardCache,
  getListCache,
  invalidateDashboard,
  isDashboardFresh,
  setDashboardCache,
  setListCache,
} from './dashboardCache'
export {
  clearGroups,
  refreshGroups,
  setGroups,
  useGroupList,
} from './groupStore'
export { newClientId, outbox } from './outbox'
export { prefetchWhenIdle } from './prefetch'
export { emitTx, onTx } from './txEvents'
