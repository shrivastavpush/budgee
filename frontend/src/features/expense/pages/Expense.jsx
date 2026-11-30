import { useEffect, useMemo, useState } from 'react'
import { useShell } from '@/app/shell/ShellContext'
import { useExpense } from '../hooks/useExpense'
import QuickAddDialog from '@/app/shell/QuickAddDialog'
import Modal from '@/shared/ui/Modal'
import DeleteAlert from '@/shared/ui/DeleteAlert'
import TransactionsView from '@/shared/ui/TransactionsView'
import { LuTrendingDown } from '@/shared/utils/icons'

const ExpenseView = () => {
  const { openQuickAdd, refreshKey } = useShell()
  const {
    expenseData,
    loading,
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

  const [editing, setEditing] = useState(null)
  const [deletingId, setDeletingId] = useState(null)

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
        amount: t.amount,
        type: 'expense',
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

  const handleDelete = async () => {
    if (await deleteExpense(deletingId)) {
      setDeletingId(null)
      fetchExpenseOverview()
    }
  }

  return (
    <>
      <TransactionsView
        title="Expense"
        description="Everything you spend, in one place."
        kind="expense"
        icon={LuTrendingDown}
        items={items}
        loading={loading}
        overview={overview}
        pagination={pagination}
        onPageChange={fetchExpenseDetails}
        onAdd={() => openQuickAdd('expense')}
        onEdit={setEditing}
        onDelete={setDeletingId}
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

      <Modal
        isOpen={deletingId !== null}
        onClose={() => setDeletingId(null)}
        title="Delete expense"
      >
        <DeleteAlert
          message="Are you sure you want to delete this expense? This can't be undone."
          onDelete={handleDelete}
          onCancel={() => setDeletingId(null)}
        />
      </Modal>
    </>
  )
}

export default ExpenseView
