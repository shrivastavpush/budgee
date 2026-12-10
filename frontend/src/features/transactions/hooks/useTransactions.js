import { useCallback, useEffect, useRef, useState } from 'react'
import { notify } from '@/shared/utils/notify.js'
import { haptic } from '@/shared/motion'
import {
  emitTx,
  getListCache,
  invalidateDashboard,
  newClientId,
  onTx,
  outbox,
  refreshCategories,
  setListCache,
} from '@/shared/store'
import { api, API_PATHS, downloadFile } from '@/shared/api'
import { amountProblem } from '@/shared/utils/validation.js'
import { userTimeZone } from '@/shared/utils/dateRange'

const PAGE_SIZE = 20
const UNDO_MS = 5000

// What differs between the two kinds of row. The combined list (kind 'all') holds
// both, so each row's own kind decides which endpoints and name field it uses.
const PARTS = {
  expense: {
    nameField: 'category',
    nameLabel: 'Category',
    paths: {
      update: API_PATHS.EXPENSE.UPDATE_EXPENSE,
      remove: API_PATHS.EXPENSE.DELETE_EXPENSE,
      download: API_PATHS.EXPENSE.DOWNLOAD_EXPENSE_EXCEL,
    },
  },
  income: {
    nameField: 'source',
    nameLabel: 'Source',
    paths: {
      update: API_PATHS.INCOME.UPDATE_INCOME,
      remove: API_PATHS.INCOME.DELETE_INCOME,
      download: API_PATHS.INCOME.DOWNLOAD_INCOME_EXCEL,
    },
  },
}
const typeOfRow = (row) =>
  row.type ?? ('category' in row ? 'expense' : 'income')
const capital = (text) => text[0].toUpperCase() + text.slice(1)

// Filters that narrow the list (the type switch and sort don't hide rows by themselves).
const narrowing = (filters) =>
  Object.entries(filters).some(
    ([k, v]) => k !== 'type' && !(k === 'sort' && v === 'newest')
  )

// Shared data layer for income and expense (the two only differ in endpoints,
// the name field, and the overview window). See useIncome / useExpense.
export const useTransactions = ({
  kind, // 'income' | 'expense' | 'all' (income and expenses together)
  nameField, // 'source' | 'category' (not for 'all')
  nameLabel, // 'Source' | 'Category' (not for 'all')
  paths, // { list, add, update(id), remove(id), overview, download }
  overviewDays,
}) => {
  // Seed from the last visit so a revisited tab paints real data immediately.
  const [cached] = useState(() => getListCache(kind))
  const [items, setItems] = useState(cached?.items ?? [])
  // Starts true when there is nothing to show yet, so the first paint is the
  // skeleton (not an empty state that flashes before it).
  const [loading, setLoading] = useState(!cached)
  const [pagination, setPagination] = useState(cached?.pagination ?? null)
  const [overview, setOverview] = useState(cached?.overview ?? [])
  const [error, setError] = useState(null) // set when the list can't load at all
  const loadedRef = useRef(Boolean(cached)) // something is on screen already
  const [summary, setSummary] = useState(cached?.summary ?? null) // totals for the current filters
  const [filters, setFilters] = useState({}) // { from, to, q, min, max, sort, category }
  const label = capital(kind === 'all' ? 'transaction' : kind)
  const pageRef = useRef(1)
  const filtersRef = useRef({}) // same as `filters`, readable inside callbacks
  const listReqRef = useRef(0) // ignore out-of-order list responses
  const overviewReqRef = useRef(0)

  const fetchDetails = useCallback(
    async (requestedPage) => {
      const nextPage =
        Number.isInteger(requestedPage) && requestedPage > 0
          ? requestedPage
          : pageRef.current || 1
      const reqId = ++listReqRef.current
      setLoading(true)
      try {
        const get = (page) =>
          api.get(paths.list, {
            params: { page, limit: PAGE_SIZE, ...filtersRef.current },
          })
        let response = await get(nextPage)
        let data = response.data?.data || []
        let currentPage = nextPage
        // Deleted the last row of the last page: step back one page.
        if (data.length === 0 && nextPage > 1) {
          const lastPage = response.data?.pagination?.pages || nextPage - 1
          currentPage = Math.max(1, Math.min(nextPage - 1, lastPage))
          response = await get(currentPage)
          data = response.data?.data || []
        }
        if (reqId !== listReqRef.current) return
        setItems(data)
        setPagination(response.data?.pagination ?? null)
        setSummary(response.data?.summary ?? null)
        setError(null)
        loadedRef.current = true
        pageRef.current = response.data?.pagination?.page || currentPage
        // Only the unfiltered first page is worth replaying on the next visit.
        if (pageRef.current === 1 && !Object.keys(filtersRef.current).length) {
          setListCache(kind, {
            ...getListCache(kind),
            items: data,
            pagination: response.data?.pagination ?? null,
            summary: response.data?.summary ?? null,
          })
        }
      } catch (e) {
        if (reqId !== listReqRef.current) return
        console.error(`Failed to fetch ${kind}`, e)
        // Keep what is on screen and say so; with nothing to show, expose `error`.
        if (loadedRef.current) notify.error(e, `Couldn't refresh ${kind}`)
        else setError(e)
      } finally {
        if (reqId === listReqRef.current) setLoading(false)
      }
    },
    // paths/kind are constants per hook instance
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  )

  // Daily totals across the whole window (not just the visible page).
  const fetchOverview = useCallback(
    async () => {
      const reqId = ++overviewReqRef.current
      try {
        const response = await api.get(paths.overview, {
          // Bucket days in the user's own timezone, like the dashboard does.
          params: {
            tz: userTimeZone(),
            // A chosen month/range drives the chart too; otherwise the rolling window.
            ...(filtersRef.current.from && filtersRef.current.to
              ? { from: filtersRef.current.from, to: filtersRef.current.to }
              : { days: overviewDays }),
          },
        })
        if (reqId !== overviewReqRef.current) return
        setOverview(response.data || [])
        // Only the default rolling window is worth replaying on the next visit.
        if (!(filtersRef.current.from && filtersRef.current.to)) {
          setListCache(kind, {
            ...getListCache(kind),
            overview: response.data || [],
          })
        }
      } catch (e) {
        if (reqId !== overviewReqRef.current) return
        console.error(`Failed to fetch ${kind} overview`, e)
        notify.error(e, `Couldn't load the ${kind} chart`)
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  )

  // Returns a message when invalid, otherwise null.
  const validate = (values, nameField, nameLabel) => {
    if (!String(values[nameField] ?? '').trim())
      return `Please enter a ${nameLabel.toLowerCase()}`
    const amountIssue = amountProblem(values.amount)
    if (amountIssue) return amountIssue
    if (!values.date) return 'Please choose a date'
    return null
  }

  const payloadOf = (values, nameField) => ({
    [nameField]: values[nameField],
    amount: values.amount,
    date: values.date,
    ...(values.note !== undefined && { note: values.note }),
    ...(values.groupId !== undefined && { groupId: values.groupId }),
  })

  // Optimistic: the row appears at once (and the dialog can close), the request
  // finishes in the background. The page refetches when it settles.
  const add = async (values) => {
    const problem = validate(values, nameField, nameLabel)
    if (problem) {
      notify.error(problem)
      return false
    }
    const tempId = `pending-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
    emitTx('pending', {
      kind,
      item: {
        _id: tempId,
        [nameField]: String(values[nameField]).trim(),
        amount: Number(values.amount),
        date: values.date,
        ...(values.note && { note: values.note }),
        ...(values.groupId && { groupId: values.groupId }),
        pending: true,
      },
    })
    const clientId = newClientId()
    const payload = { ...payloadOf(values, nameField), clientId }
    api
      .post(paths.add, payload)
      .then(() => {
        invalidateDashboard()
        notify.success(`${label} added`)
        refreshCategories() // a new name becomes a category
        emitTx('settled', { kind })
      })
      .catch((error) => {
        if (!error.response) {
          // No connection: keep it on this device and send it when we're back.
          outbox.add({ id: clientId, kind, url: paths.add, payload })
          emitTx('queued', { kind, id: tempId })
          notify.info('Saved on this device. It will sync when you are online.')
          return
        }
        console.error(`Error while adding ${kind}`, error)
        emitTx('failed', { kind, id: tempId })
        notify.error(error, `Couldn't add ${kind}`)
      })
    return true
  }

  // Show other instances' optimistic rows (only on the unfiltered list). The combined
  // list takes both kinds, tagged like its server rows, unless a type is chosen.
  useEffect(() => {
    const mine = (e) => e.kind === kind || kind === 'all'
    const offPending = onTx('pending', (e) => {
      if (!mine(e) || narrowing(filtersRef.current)) return
      const only = filtersRef.current.type
      if (only && only !== e.kind) return
      const row =
        kind === 'all'
          ? {
              ...e.item,
              type: e.kind,
              name: e.item[PARTS[e.kind].nameField],
            }
          : e.item
      setItems((prev) => [row, ...prev])
    })
    const offQueued = onTx('queued', (e) => {
      if (!mine(e)) return
      setItems((prev) =>
        prev.map((t) => (t._id === e.id ? { ...t, queued: true } : t))
      )
    })
    const offFailed = onTx('failed', (e) => {
      if (mine(e)) setItems((prev) => prev.filter((t) => t._id !== e.id))
    })
    return () => {
      offPending()
      offQueued()
      offFailed()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Optimistic: the row shows the new values at once and the dialog closes; if the
  // server refuses, the old values come back and an error says why.
  const edit = async (id, values) => {
    const rowKind =
      kind === 'all' ? typeOfRow(items.find((t) => t._id === id) ?? {}) : kind
    const part =
      kind === 'all' ? PARTS[rowKind] : { nameField, nameLabel, paths }
    const problem = validate(values, part.nameField, part.nameLabel)
    if (problem) {
      notify.error(problem)
      return false
    }
    const snapshot = items
    setItems((prev) =>
      prev.map((t) =>
        t._id === id
          ? {
              ...t,
              [part.nameField]: String(values[part.nameField]).trim(),
              ...(kind === 'all' && {
                name: String(values[part.nameField]).trim(),
              }),
              amount: Number(values.amount),
              date: values.date,
              ...(values.note !== undefined && { note: values.note }),
              ...(values.groupId !== undefined && {
                groupId: values.groupId ?? undefined,
              }),
            }
          : t
      )
    )
    api
      .patch(part.paths.update(id), payloadOf(values, part.nameField))
      .then(() => {
        invalidateDashboard()
        notify.success(`${capital(rowKind)} updated`)
        refreshCategories()
        fetchDetails()
        fetchOverview()
      })
      .catch((error) => {
        console.error(`Error while updating ${rowKind}`, error)
        setItems(snapshot)
        notify.error(error, `Couldn't update ${rowKind}`)
      })
    return true
  }

  // Delete with Undo: the row disappears now, the request is sent after the Undo
  // window. Undo (or a failure) brings the row back.
  const remove = async (id) => {
    const rowKind =
      kind === 'all' ? typeOfRow(items.find((t) => t._id === id) ?? {}) : kind
    const removePath = (kind === 'all' ? PARTS[rowKind] : { paths }).paths
      .remove
    setItems((prev) => prev.filter((t) => t._id !== id))
    let undone = false
    const timer = setTimeout(async () => {
      if (undone) return
      try {
        await api.delete(removePath(id))
        invalidateDashboard()
        fetchDetails()
        fetchOverview()
      } catch (error) {
        console.error(`Error while deleting ${rowKind}`, error)
        notify.error(error, `Couldn't delete ${rowKind}. It has been restored.`)
        fetchDetails()
      }
    }, UNDO_MS)
    notify.neutral(`${capital(rowKind)} deleted`, {
      duration: UNDO_MS,
      action: {
        label: 'Undo',
        onClick: () => {
          haptic('success')
          undone = true
          clearTimeout(timer)
          fetchDetails()
        },
      },
    })
    return true
  }

  // Merge a partial filter set (empty values clear a key) and reload page 1.
  const applyFilters = (patch = {}) => {
    const next = { ...filtersRef.current, ...patch }
    for (const key of Object.keys(next)) {
      if (next[key] === '' || next[key] == null) delete next[key]
    }
    const rangeChanged =
      next.from !== filtersRef.current.from || next.to !== filtersRef.current.to
    filtersRef.current = next
    setFilters(next)
    if (rangeChanged) fetchOverview()
    return fetchDetails(1)
  }

  const clearFilters = () => {
    const hadRange = Boolean(filtersRef.current.from || filtersRef.current.to)
    filtersRef.current = {}
    setFilters({})
    if (hadRange) fetchOverview()
    return fetchDetails(1)
  }

  const downloadReport = ({ from, to } = {}) => {
    const params = {}
    if (from) params.from = from
    if (to) params.to = to
    if (filtersRef.current.category)
      params.category = filtersRef.current.category
    // The combined list exports one file per kind (just the chosen one if filtered).
    const kinds =
      kind !== 'all'
        ? [kind]
        : [filtersRef.current.type ?? 'expense'].concat(
            filtersRef.current.type ? [] : ['income']
          )
    // One after the other: browsers drop a second download started in the same tick.
    return kinds.reduce(
      (done, k) =>
        done.then(() =>
          downloadFile(PARTS[k].paths.download, `${k}-details.xlsx`, params)
        ),
      Promise.resolve()
    )
  }

  return {
    items,
    loading,
    error,
    pagination,
    overview,
    fetchDetails,
    fetchOverview,
    add,
    edit,
    remove,
    downloadReport,
    filters,
    summary,
    applyFilters,
    clearFilters,
  }
}
