import { useMemo } from 'react'
import { useInfiniteQuery } from '@tanstack/react-query'
import { listQuery } from '../queries'

// The last few distinct amounts the user entered under `name` (newest first), read
// from the already-cached first page of the unfiltered Transactions list: no extra request
// beyond that page. Powers the one-tap amount chips in the add form.
export const useRecentAmounts = (kind, name, limit = 3) => {
  const { data } = useInfiniteQuery(listQuery({}))
  const key = name.trim().toLowerCase()
  return useMemo(() => {
    if (!key) return []
    const seen = new Set()
    for (const t of data?.pages[0]?.items ?? []) {
      if (t.pending || t.type !== kind) continue
      if (String(t.name ?? t.category ?? t.source ?? '').toLowerCase() !== key)
        continue
      seen.add(t.amount)
      if (seen.size === limit) break
    }
    return [...seen]
  }, [data, kind, key, limit])
}
