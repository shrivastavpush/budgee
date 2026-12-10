import { useCallback, useEffect, useRef, useState } from 'react'
import { notify } from '@/shared/utils/notify.js'
import { getListCache, setListCache } from '@/shared/utils/dashboardCache.js'

/**
 * Standard "load a resource" state: { data, loading, error, reload, setData }.
 * - `loading` is true until the first attempt settles.
 * - A failed first load sets `error` (the page shows <ErrorState onRetry={reload} />).
 * - A failed refresh while data is already on screen keeps the data and shows a toast.
 * - With a `cacheKey`, the last result is kept in memory: a revisited screen paints it
 *   at once (no skeleton) while a fresh copy loads behind it, exactly like the
 *   Income and Expense lists. The cache is dropped when the user changes.
 */
export const useLoader = ({ load, failure, initialData, cacheKey }) => {
  const [cached] = useState(() => (cacheKey ? getListCache(cacheKey) : null))
  const [data, setData] = useState(cached ? cached.data : initialData)
  const [loading, setLoading] = useState(!cached)
  const [error, setError] = useState(null)
  const loadRef = useRef(load)
  useEffect(() => {
    loadRef.current = load
  })
  const hasData = useRef(Boolean(cached))

  const reload = useCallback(async () => {
    try {
      const next = await loadRef.current()
      hasData.current = true
      if (cacheKey) setListCache(cacheKey, { data: next })
      setData(next)
      setError(null)
    } catch (e) {
      console.error(failure, e)
      if (hasData.current) notify.error(e, failure)
      else setError(e)
    } finally {
      setLoading(false)
    }
  }, [failure, cacheKey])

  return { data, setData, loading, error, reload }
}
