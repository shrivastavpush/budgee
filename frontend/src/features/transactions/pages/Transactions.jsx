import { useEffect, useMemo, useState } from 'react'
import { useShell } from '@/app/shell/ShellContext'
import QuickAddDialog from '@/app/shell/QuickAddDialog'
import { useCategoryState } from '@/shared/store'
import { useTransactions } from '../hooks/useTransactions'
import { useRangeFromUrl } from '../hooks/useRangeFromUrl'
import TransactionsView from '../components/TransactionsView'
import { toRow } from '../rows'
import { kindOfRow } from '../kinds'

// Income and expenses on one screen: switch All / Expenses / Income, with one search,
// one date range and the dropdown filters. Adding goes through the shared quick-add
// dialog (it opens on the kind being viewed).
const Transactions = () => {
  const { openQuickAdd, setAddType } = useShell()
  const {
    items: rows,
    loading,
    error,
    refetch,
    total,
    hasMore,
    loadMoreFailed,
    loadingMore,
    loadMore,
    edit,
    remove,
    bulk,
    downloadReport,
    filters,
    summary,
    applyFilters,
    overview,
  } = useTransactions()
  const { items: categories } = useCategoryState()
  const [editing, setEditing] = useState(null)

  useRangeFromUrl(applyFilters)
  useEffect(() => {
    setAddType(filters.type)
    return () => setAddType(null)
  }, [filters.type, setAddType])

  const items = useMemo(() => rows.map((t) => toRow(t, kindOfRow(t))), [rows])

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
        onRetry={refetch}
        overview={overview}
        matchCount={total}
        hasMore={hasMore}
        loadMoreFailed={loadMoreFailed}
        loadingMore={loadingMore}
        onLoadMore={loadMore}
        onAdd={() => openQuickAdd(filters.type)}
        onEdit={setEditing}
        onDelete={remove}
        onBulk={bulk}
        onDownload={downloadReport}
        filters={filters}
        summary={summary}
        onFilters={onFilters}
        onClearFilters={onClearFilters}
      />

      <QuickAddDialog
        type={editing ? kindOfRow(editing) : null}
        initialData={editing}
        onClose={() => setEditing(null)}
        onAddExpense={handleEdit}
        onAddIncome={handleEdit}
      />
    </>
  )
}

export default Transactions
