import { IconPayments, IconWallet } from '@/shared/utils/icons'
import SegmentedControl from '@/shared/ui/SegmentedControl'
import {
  Dialog,
  DialogContent,
  DialogHeader,
} from '@/shared/ui/primitives/dialog'
import AddIncomeForm from '@/features/income/components/AddIncomeForm'
import AddExpenseForm from '@/features/expense/components/AddExpenseForm'

const TYPES = [
  { value: 'expense', label: 'Expense', icon: IconPayments },
  { value: 'income', label: 'Income', icon: IconWallet },
]

// The one dialog for adding or editing a transaction. Adding shows an
// Expense / Income switch at the top; editing (initialData set) fixes the type.
const QuickAddDialog = ({
  type,
  onTypeChange,
  onClose,
  onAddIncome,
  onAddExpense,
  initialData,
  defaultGroupId,
}) => {
  const editing = Boolean(initialData)

  return (
    <Dialog open={Boolean(type)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[92vh] max-w-[28rem] overflow-y-auto">
        <DialogHeader
          icon={type === 'income' ? IconWallet : IconPayments}
          title={editing ? `Edit ${type}` : 'New transaction'}
          description={
            editing
              ? 'Update the details below.'
              : 'Record money coming in or going out.'
          }
        />

        {!editing && (
          <SegmentedControl
            label="Transaction type"
            options={TYPES}
            value={type}
            onChange={onTypeChange}
            className="mt-5"
          />
        )}

        <div className="mt-5">
          {type === 'income' && (
            <AddIncomeForm
              key={`income-${initialData?._id}`}
              initialData={initialData}
              defaultGroupId={defaultGroupId}
              onAddIncome={onAddIncome}
            />
          )}
          {type === 'expense' && (
            <AddExpenseForm
              key={`expense-${initialData?._id}`}
              initialData={initialData}
              defaultGroupId={defaultGroupId}
              onAddExpense={onAddExpense}
            />
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default QuickAddDialog
