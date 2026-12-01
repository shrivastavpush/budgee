import { useCallback, useEffect, useRef, useState } from 'react'
import { notify } from '../utils/notify'

/**
 * Standard "load a resource" state: { data, loading, error, reload, setData }.
 * - `loading` is true until the first attempt settles.
 * - A failed first load sets `error` (the page shows <ErrorState onRetry={reload} />).
 * - A failed refresh while data is already on screen keeps the data and shows a toast.
 */
export const useLoader = ({ load, failure, initialData }) => {
  const [data, setData] = useState(initialData)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const loadRef = useRef(load)
  useEffect(() => {
    loadRef.current = load
  })
  const hasData = useRef(false)

  const reload = useCallback(async () => {
    try {
      const next = await loadRef.current()
      hasData.current = true
      setData(next)
      setError(null)
    } catch (e) {
      console.error(failure, e)
      if (hasData.current) notify.error(e, failure)
      else setError(e)
    } finally {
      setLoading(false)
    }
  }, [failure])

  return { data, setData, loading, error, reload }
}
