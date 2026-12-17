import { useCallback, useMemo, useState } from 'react'
import {
  keepPreviousData,
  useInfiniteQuery,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { notify } from '@/shared/utils/notify.js'
import { refreshCategories } from '@/shared/store'
import { invalidateTransactionData, keys, useAction } from '@/shared/query'
import { api, API_PATHS, downloadFile } from '@/shared/api'
import { capital, deleteWithUndo } from '../actions'
import { KINDS, kindOfRow } from '../kinds'
import { mapItems, patchLists } from '../cache'
import { payloadOf, validate } from '../payload'
import { listQuery, overviewQuery, overviewRange } from '../queries'

// Data layer of the combined Transactions screen: the filtered list (loaded a page at
// a time with a cursor) and the chart's daily totals (both cached per filter set), plus optimistic edit and
// delete. Adding lives in useAddTransaction.
// Gap: no component test yet for the optimistic edit/delete rollback.
export const useTransactions = () => {
  const qc = useQueryClient()
  const act = useAction()
  const [filters, setFilters] = useState({}) // { type, from, to, q, min, max, sort, category, groupId }

  // keepPreviousData: the old rows stay on screen while a new filter loads.
  const list = useInfiniteQuery({
    ...listQuery(filters),
    placeholderData: keepPreviousData,
  })
  const chart = useQuery({
    ...overviewQuery(overviewRange(filters)),
    placeholderData: keepPreviousData,
  })
  const items = useMemo(
    () => list.data?.pages.flatMap((p) => p.items) ?? [],
    [list.data]
  )
  const first = list.data?.pages[0]

  // Merge a partial filter set (empty values clear a key); the list starts over.
  const applyFilters = useCallback((patch = {}) => {
    setFilters((prev) => {
      const next = { ...prev, ...patch }
      for (const key of Object.keys(next)) {
        if (next[key] === '' || next[key] == null) delete next[key]
      }
      return next
    })
  }, [])

  const clearFilters = useCallback(() => {
    setFilters({})
  }, [])

  const rowKindOf = (id) => kindOfRow(items.find((t) => t._id === id) ?? {})

  // Optimistic: the row shows the new values at once and the dialog closes; if the
  // server refuses, the old values come back and an error says why.
  const edit = async (id, values) => {
    const rowKind = rowKindOf(id)
    const part = KINDS[rowKind]
    const problem = validate(values, part.nameField, part.nameLabel)
    if (problem) {
      notify.error(problem)
      return false
    }
    const name = String(values[part.nameField]).trim()
    const undo = patchLists(qc, (data) =>
      mapItems(data, (rows) =>
        rows.map((t) =>
          t._id === id
            ? {
                ...t,
                [part.nameField]: name,
                name,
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
    )
    act(
      () => api.patch(part.paths.update(id), payloadOf(values, part.nameField)),
      {
        success: `${capital(rowKind)} updated`,
        failure: `Couldn't update ${rowKind}`,
      }
    ).then(({ ok }) => {
      if (!ok) return undo()
      invalidateTransactionData()
      refreshCategories()
    })
    return true
  }

  // Delete with Undo: the row disappears now, the request is sent after the Undo
  // window. Undo (or a failure) brings the row back.
  const remove = async (id) => {
    const rowKind = rowKindOf(id)
    const undo = patchLists(qc, (data) =>
      mapItems(data, (rows) => rows.filter((t) => t._id !== id))
    )
    const restore = () => {
      undo()
      qc.invalidateQueries({ queryKey: keys.transactions })
    }
    deleteWithUndo({
      path: KINDS[rowKind].paths.remove(id),
      kind: rowKind,
      onDeleted: () => {}, // deleteWithUndo already refetches the lists
      onRestore: restore,
    })
    return true
  }

  // Delete, or give one category/source to, several rows at once (max 100).
  const bulk = async (rows, action, category) => {
    const items = rows.map((r) => ({ id: r._id, type: kindOfRow(r) }))
    const n = items.length
    const noun = n === 1 ? 'transaction' : 'transactions'
    const { ok } = await act(
      () => api.post(API_PATHS.TRANSACTION.BULK, { action, items, category }),
      {
        success:
          action === 'delete' ? `${n} ${noun} deleted` : `${n} ${noun} updated`,
        failure:
          action === 'delete'
            ? `Couldn't delete the ${noun}`
            : `Couldn't update the ${noun}`,
      }
    )
    if (ok) {
      invalidateTransactionData()
      refreshCategories()
    }
    return ok
  }

  const downloadReport = ({ from, to } = {}) => {
    const params = {}
    if (from) params.from = from
    if (to) params.to = to
    if (filters.category) params.category = filters.category
    if (filters.groupId) params.groupId = filters.groupId
    // The combined list exports one file per kind (just the chosen one if filtered).
    const kinds = filters.type ? [filters.type] : ['expense', 'income']
    // One after the other: browsers drop a second download started in the same tick.
    return kinds.reduce(
      (done, k) =>
        done.then(() =>
          downloadFile(KINDS[k].paths.download, `${k}-details.xlsx`, params)
        ),
      Promise.resolve()
    )
  }

  return {
    items,
    // Anything in flight except "load more" (first load, a filter change, a refresh).
    loading: list.isFetching && !list.isFetchingNextPage,
    error: list.data === undefined ? list.error : null,
    total: first?.total ?? items.length, // everything matching, not just what's loaded
    summary: first?.summary ?? null,
    hasMore: Boolean(list.hasNextPage),
    loadingMore: list.isFetchingNextPage,
    loadMore: list.fetchNextPage,
    overview: chart.data ?? [],
    filters,
    applyFilters,
    clearFilters,
    refetch: () => Promise.all([list.refetch(), chart.refetch()]),
    edit,
    remove,
    bulk,
    downloadReport,
  }
}
