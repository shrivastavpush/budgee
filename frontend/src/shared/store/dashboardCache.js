// Last transactions list/overview per kind: shown instantly when the Transactions tab
// is revisited while fresh data loads behind it (stale-while-revalidate).
// TODO: moves into the query cache with the useTransactions migration.
const lists = new Map()
export const getListCache = (kind) => lists.get(kind) ?? null
export const setListCache = (kind, snapshot) => lists.set(kind, snapshot)
export const clearListCache = () => lists.clear()
