import { useMemo } from 'react'
import { useInfiniteQuery } from '@tanstack/react-query'
import { listQuery } from '../queries'
import { frequentEntries } from '../frequent'

// One-tap "Chai ₹20" shortcuts from the cached first page of the Transactions list.
export const useFrequentEntries = (kind, enabled = true) => {
  const { data } = useInfiniteQuery(listQuery({}))
  return useMemo(
    () => (enabled ? frequentEntries(data?.pages[0]?.items, kind) : []),
    [data, kind, enabled]
  )
}
