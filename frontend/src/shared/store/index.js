// Public surface of the client-side data module: shared caches, the offline outbox
// and the transaction event bus. Server data itself lives in the query cache
// (`@/shared/query`).
export {
  categoriesQuery,
  refreshCategories,
  useCategoryLook,
  useCategoryNames,
  useCategoryState,
} from './categoryStore'
export { groupsQuery, useGroupList } from './groupStore'
export { newClientId, outbox } from './outbox'
export { emitTx, onTx } from './txEvents'
