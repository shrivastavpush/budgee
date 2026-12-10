import { useEffect, useMemo, useState } from 'react'
import { useShell } from '@/app/shell/ShellContext'
import QuickAddDialog from '@/app/shell/QuickAddDialog'
import { API_PATHS } from '@/shared/api'
import { useCategoryState } from '@/shared/store'
import { useTransactions } from '../hooks/useTransactions'
import { useRangeFromUrl } from '../hooks/useRangeFromUrl'
import TransactionsView from '../components/TransactionsView'

const paths = {
  list: API_PATHS.TRANSACTION.LIST,
  overview: API_PATHS.TRANSACTION.OVERVIEW,
}

const kindOf = (raw) => raw.type ?? ('category' in raw ? 'expense' : 'income')

// Income and expenses on one screen: switch All / Expenses / Income, with one search,
// one date range and the dropdown filters. Adding goes through the shared quick-add
// dialog (it opens on the kind being viewed).
const Transactions = () => {
  const { openQuickAdd, refreshKey, setAddType } = useShell()
  const {
    items: rows,
    loading,
    error,
    fetchDetails,
    fetchOverview,
    edit,
    remove,
    downloadReport,
    filters,
    summary,
    applyFilters,
    pagination,
    overview,
  } = useTransactions({ kind: 'all', paths, overviewDays: 30 })
  const { items: categories } = useCategoryState()
  const [editing, setEditing] = useState(null)

  useRangeFromUrl(applyFilters)
  useEffect(() => {
    setAddType(filters.type)
    return () => setAddType(null)
  }, [filters.type, setAddType])

  // Refetch on mount and whenever the quick-add dialog saves something.
  useEffect(() => {
    fetchDetails(1)
    fetchOverview()
  }, [fetchDetails, fetchOverview, refreshKey])

  const items = useMemo(
    () =>
      rows.map((t) => ({
        id: t._id,
        title: t.name ?? t.category ?? t.source,
        icon: t.icon,
        date: t.date,
        note: t.note,
        amount: t.amount,
        type: kindOf(t),
        pending: t.pending,
        queued: t.queued,
        raw: t,
      })),
    [rows]
  )

  // Changing the type drops a chosen category that doesn't exist for it.
  const onFilters = (patch) => {
    if (patch.type !== undefined && filters.category) {
      const known = categories.some(
        (c) =>
          (patch.type === '' || c.type === patch.type) &&
          c.name.toLowerCase() === filters.category.toLowerCase()
      )
      if (!known) patch = { ...patch, category: '' }
    }
    return applyFilters(patch)
  }
  // "Clear" empties search, category and dates but keeps the type being viewed.
  const onClearFilters = () =>
    applyFilters({ q: '', category: '', from: '', to: '' })

  const handleEdit = async (payload) => {
    const ok = await edit(editing._id, payload)
    if (ok) setEditing(null)
    return ok
  }

  return (
    <>
      <TransactionsView
        items={items}
        loading={loading}
        error={error}
        onRetry={() => {
          fetchDetails(1)
          fetchOverview()
        }}
        overview={overview}
        pagination={pagination}
        onPageChange={fetchDetails}
        onAdd={() => openQuickAdd(filters.type)}
        onEdit={setEditing}
        onDelete={remove}
        onDownload={downloadReport}
        filters={filters}
        summary={summary}
        onFilters={onFilters}
        onClearFilters={onClearFilters}
      />

      <QuickAddDialog
        type={editing ? kindOf(editing) : null}
        initialData={editing}
        onClose={() => setEditing(null)}
        onAddExpense={handleEdit}
        onAddIncome={handleEdit}
      />
    </>
  )
}

export default Transactions
