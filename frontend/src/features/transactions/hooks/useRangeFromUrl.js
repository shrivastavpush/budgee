import { useEffect, useRef } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'

const DAY = /^\d{4}-\d{2}-\d{2}$/

// Opens a list already filtered to ?from=YYYY-MM-DD&to=YYYY-MM-DD (e.g. from a month
// card), then drops the params so a refresh or back-navigation starts clean.
export const useRangeFromUrl = (applyFilters) => {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const done = useRef(false)
  const from = params.get('from')
  const to = params.get('to')

  useEffect(() => {
    if (done.current || !from || !to) return
    done.current = true
    if (DAY.test(from) && DAY.test(to)) applyFilters({ from, to })
    navigate({ search: '' }, { replace: true })
    // applyFilters changes identity every render; the URL is read once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [from, to])
}
