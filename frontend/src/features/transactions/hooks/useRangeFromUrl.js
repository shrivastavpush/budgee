import { useEffect, useRef } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'

const DAY = /^\d{4}-\d{2}-\d{2}$/
const TYPES = ['income', 'expense']

// Opens the list already filtered to ?type=income|expense and/or
// ?from=YYYY-MM-DD&to=YYYY-MM-DD (from a month card, a shortcut or an old link), then
// drops the params so a refresh or back-navigation starts clean.
export const useRangeFromUrl = (applyFilters) => {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const done = useRef(false)
  const type = params.get('type')
  const from = params.get('from')
  const to = params.get('to')

  useEffect(() => {
    if (done.current || !(type || (from && to))) return
    done.current = true
    const patch = {}
    if (TYPES.includes(type)) patch.type = type
    if (DAY.test(from ?? '') && DAY.test(to ?? ''))
      Object.assign(patch, { from, to })
    if (Object.keys(patch).length) applyFilters(patch)
    navigate({ search: '' }, { replace: true })
    // applyFilters changes identity every render; the URL is read once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type, from, to])
}
