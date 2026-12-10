import { useEffect, useMemo, useState } from 'react'
import { useRangeFromUrl } from '@/features/transactions/hooks/useRangeFromUrl'
import { useShell } from '@/app/shell/ShellContext'
import { useIncome } from '../hooks/useIncome'
import QuickAddDialog from '@/app/shell/QuickAddDialog'
import TransactionsView from '@/features/transactions/components/TransactionsView'

const IncomeView = () => {
  const { openQuickAdd, refreshKey } = useShell()
  const {
    incomeData,
    loading,
    error,
    fetchIncomeDetails,
    editIncome,
    deleteIncome,
    downloadIncomeReport,
    filters,
    summary,
    applyFilters,
    clearFilters,
    pagination,
    overview,
    fetchIncomeOverview,
  } = useIncome()

  useRangeFromUrl(applyFilters)

  const [editing, setEditing] = useState(null)

  // Refetch on mount and whenever the quick-add dialog saves something.
  useEffect(() => {
    fetchIncomeDetails(1)
    fetchIncomeOverview()
  }, [fetchIncomeDetails, fetchIncomeOverview, refreshKey])

  const items = useMemo(
    () =>
      (incomeData || []).map((t) => ({
        id: t._id,
        title: t.source,
        icon: t.icon,
        date: t.date,
        note: t.note,
        amount: t.amount,
        type: 'income',
        pending: t.pending,
        queued: t.queued,
        raw: t,
      })),
    [incomeData]
  )

  const handleEdit = async (payload) => {
    if (await editIncome(editing._id, payload)) {
      setEditing(null)
      fetchIncomeOverview()
    }
  }

  return (
    <>
      <TransactionsView
        title="Income"
        description="Every source of money coming in."
        kind="income"
        items={items}
        loading={loading}
        error={error}
        onRetry={() => {
          fetchIncomeDetails(1)
          fetchIncomeOverview()
        }}
        overview={overview}
        pagination={pagination}
        onPageChange={fetchIncomeDetails}
        onAdd={() => openQuickAdd('income')}
        onEdit={setEditing}
        onDelete={deleteIncome}
        onDownload={downloadIncomeReport}
        filters={filters}
        summary={summary}
        onFilters={applyFilters}
        onClearFilters={clearFilters}
        chartTitle="Income trend"
        chartDescription="Daily totals, last 30 days"
        emptyTitle="No income yet"
        emptyText="Use Add income to record your first one."
      />

      <QuickAddDialog
        type={editing ? 'income' : null}
        initialData={editing}
        onClose={() => setEditing(null)}
        onAddIncome={handleEdit}
      />
    </>
  )
}

export default IncomeView
