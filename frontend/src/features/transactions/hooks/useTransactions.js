import { useCallback, useState } from 'react'
import {
  keepPreviousData,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { notify } from '@/shared/utils/notify.js'
import { refreshCategories } from '@/shared/store'
import { invalidateTransactionData, keys, useAction } from '@/shared/query'
import { api, downloadFile } from '@/shared/api'
import { capital, deleteWithUndo } from '../actions'
import { KINDS, kindOfRow } from '../kinds'
import { patchLists } from '../cache'
import { payloadOf, validate } from '../payload'
import { listQuery, overviewQuery, overviewRange } from '../queries'

// Data layer of the combined Transactions screen: the filtered, paged list and the
// chart's daily totals (both cached per filter set and page), plus optimistic edit and
// delete. Adding lives in useAddTransaction.
// Gap: no component test yet for the optimistic edit/delete rollback.
export const useTransactions = () => {
  const qc = useQueryClient()
  const act = useAction()
  const [filters, setFilters] = useState({}) // { type, from, to, q, min, max, sort, category, groupId }
  const [page, setPage] = useState(1)

  // keepPreviousData: the old rows stay on screen while a new page or filter loads.
  const list = useQuery({
    ...listQuery(filters, page),
    placeholderData: keepPreviousData,
  })
  const chart = useQuery({
    ...overviewQuery(overviewRange(filters)),
    placeholderData: keepPreviousData,
  })
  const items = list.data?.items ?? []

  // Merge a partial filter set (empty values clear a key) and go back to page 1.
  const applyFilters = useCallback((patch = {}) => {
    setFilters((prev) => {
      const next = { ...prev, ...patch }
      for (const key of Object.keys(next)) {
        if (next[key] === '' || next[key] == null) delete next[key]
      }
      return next
    })
    setPage(1)
  }, [])

  const clearFilters = useCallback(() => {
    setFilters({})
    setPage(1)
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
    const undo = patchLists(qc, (data) => ({
      ...data,
      items: data.items.map((t) =>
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
      ),
    }))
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
    const lastOnPage = items.length === 1 && page > 1
    const undo = patchLists(qc, (data) => ({
      ...data,
      items: data.items.filter((t) => t._id !== id),
    }))
    const restore = () => {
      undo()
      qc.invalidateQueries({ queryKey: keys.transactions })
    }
    deleteWithUndo({
      path: KINDS[rowKind].paths.remove(id),
      kind: rowKind,
      // The server rows are refetched by deleteWithUndo; step back off an emptied page.
      onDeleted: () => lastOnPage && setPage((p) => p - 1),
      onRestore: restore,
    })
    return true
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
    // Anything in flight (first load, a page or filter change, a refresh).
    loading: list.isFetching,
    error: list.data === undefined ? list.error : null,
    pagination: list.data?.pagination ?? null,
    summary: list.data?.summary ?? null,
    overview: chart.data ?? [],
    filters,
    applyFilters,
    clearFilters,
    goToPage: setPage,
    refetch: () => Promise.all([list.refetch(), chart.refetch()]),
    edit,
    remove,
    downloadReport,
  }
}
