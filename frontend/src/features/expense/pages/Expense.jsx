import { useEffect, useMemo, useState } from 'react'
import { useRangeFromUrl } from '@/features/transactions/hooks/useRangeFromUrl'
import { useShell } from '@/app/shell/ShellContext'
import { useExpense } from '../hooks/useExpense'
import QuickAddDialog from '@/app/shell/QuickAddDialog'
import TransactionsView from '@/features/transactions/components/TransactionsView'

const ExpenseView = () => {
  const { openQuickAdd, refreshKey } = useShell()
  const {
    expenseData,
    loading,
    error,
    fetchExpenseDetails,
    editExpense,
    deleteExpense,
    downloadExpenseReport,
    filters,
    summary,
    applyFilters,
    clearFilters,
    pagination,
    overview,
    fetchExpenseOverview,
  } = useExpense()

  useRangeFromUrl(applyFilters)

  const [editing, setEditing] = useState(null)

  // Refetch on mount and whenever the quick-add dialog saves something.
  useEffect(() => {
    fetchExpenseDetails(1)
    fetchExpenseOverview()
  }, [fetchExpenseDetails, fetchExpenseOverview, refreshKey])

  const items = useMemo(
    () =>
      (expenseData || []).map((t) => ({
        id: t._id,
        title: t.category,
        icon: t.icon,
        date: t.date,
        note: t.note,
        amount: t.amount,
        type: 'expense',
        pending: t.pending,
        queued: t.queued,
        raw: t,
      })),
    [expenseData]
  )

  const handleEdit = async (payload) => {
    if (await editExpense(editing._id, payload)) {
      setEditing(null)
      fetchExpenseOverview()
    }
  }

  return (
    <>
      <TransactionsView
        title="Expense"
        description="Everything you spend, in one place."
        kind="expense"
        items={items}
        loading={loading}
        error={error}
        onRetry={() => {
          fetchExpenseDetails(1)
          fetchExpenseOverview()
        }}
        overview={overview}
        pagination={pagination}
        onPageChange={fetchExpenseDetails}
        onAdd={() => openQuickAdd('expense')}
        onEdit={setEditing}
        onDelete={deleteExpense}
        onDownload={downloadExpenseReport}
        filters={filters}
        summary={summary}
        onFilters={applyFilters}
        onClearFilters={clearFilters}
        chartTitle="Spending trend"
        chartDescription="Daily totals, last 30 days"
        emptyTitle="No expenses yet"
        emptyText="Use Add expense to record your first one."
      />

      <QuickAddDialog
        type={editing ? 'expense' : null}
        initialData={editing}
        onClose={() => setEditing(null)}
        onAddExpense={handleEdit}
      />
    </>
  )
}

export default ExpenseView
