import { useEffect, useMemo, useState } from 'react'
import { useShell } from '@/app/shell/ShellContext'
import { useIncome } from '../hooks/useIncome'
import QuickAddDialog from '@/app/shell/QuickAddDialog'
import Modal from '@/shared/ui/Modal'
import DeleteAlert from '@/shared/ui/DeleteAlert'
import TransactionsView from '@/shared/ui/TransactionsView'
import { LuTrendingUp } from '@/shared/utils/icons'

const IncomeView = () => {
  const { openQuickAdd, refreshKey } = useShell()
  const {
    incomeData,
    loading,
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

  const [editing, setEditing] = useState(null)
  const [deletingId, setDeletingId] = useState(null)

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
        amount: t.amount,
        type: 'income',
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

  const handleDelete = async () => {
    if (await deleteIncome(deletingId)) {
      setDeletingId(null)
      fetchIncomeOverview()
    }
  }

  return (
    <>
      <TransactionsView
        title="Income"
        description="Every source of money coming in."
        kind="income"
        icon={LuTrendingUp}
        items={items}
        loading={loading}
        overview={overview}
        pagination={pagination}
        onPageChange={fetchIncomeDetails}
        onAdd={() => openQuickAdd('income')}
        onEdit={setEditing}
        onDelete={setDeletingId}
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

      <Modal
        isOpen={deletingId !== null}
        onClose={() => setDeletingId(null)}
        title="Delete income"
      >
        <DeleteAlert
          message="Are you sure you want to delete this income? This can't be undone."
          onDelete={handleDelete}
          onCancel={() => setDeletingId(null)}
        />
      </Modal>
    </>
  )
}

export default IncomeView
