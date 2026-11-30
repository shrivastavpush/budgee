import { LuHandCoins, LuWalletMinimal } from '@/shared/utils/icons'
import SegmentedControl from '@/shared/ui/SegmentedControl'
import {
  Dialog,
  DialogContent,
  DialogHeader,
} from '@/shared/ui/primitives/dialog'
import AddIncomeForm from '@/features/income/components/AddIncomeForm'
import AddExpenseForm from '@/features/expense/components/AddExpenseForm'

const TYPES = [
  { value: 'expense', label: 'Expense', icon: LuHandCoins },
  { value: 'income', label: 'Income', icon: LuWalletMinimal },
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
}) => {
  const editing = Boolean(initialData)

  return (
    <Dialog open={Boolean(type)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        className="max-h-[92vh] max-w-[460px] overflow-y-auto"
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        <DialogHeader
          icon={type === 'income' ? LuWalletMinimal : LuHandCoins}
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
              onAddIncome={onAddIncome}
            />
          )}
          {type === 'expense' && (
            <AddExpenseForm
              key={`expense-${initialData?._id}`}
              initialData={initialData}
              onAddExpense={onAddExpense}
            />
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default QuickAddDialog
