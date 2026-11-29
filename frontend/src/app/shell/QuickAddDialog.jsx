import { LuHandCoins, LuWalletMinimal } from '@/shared/utils/icons'
import { cn } from '@/shared/lib/utils'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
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
      <DialogContent className="max-h-[92vh] max-w-[460px] overflow-y-auto">
        <DialogTitle className="pr-8 text-xl">
          {editing ? `Edit ${type}` : 'New transaction'}
        </DialogTitle>
        <DialogDescription className="mt-1">
          {editing
            ? 'Update the details below.'
            : 'Record money coming in or going out.'}
        </DialogDescription>

        {!editing && (
          <div
            role="tablist"
            aria-label="Transaction type"
            className="mt-5 grid grid-cols-2 gap-1 rounded-xl bg-muted p-1"
          >
            {TYPES.map(({ value, label, icon: Icon }) => (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={type === value}
                onClick={() => onTypeChange(value)}
                className={cn(
                  'flex cursor-pointer items-center justify-center gap-2 rounded-lg py-2 text-sm font-semibold transition-all outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40',
                  type === value
                    ? 'bg-card text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <Icon aria-hidden="true" />
                {label}
              </button>
            ))}
          </div>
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
