import TransactionForm from '@/features/transactions/components/TransactionForm.jsx'

const AddExpenseForm = ({ onAddExpense, initialData, defaultGroupId }) => (
  <TransactionForm
    kind="expense"
    initialData={initialData}
    defaultGroupId={defaultGroupId}
    onSubmit={onAddExpense}
  />
)

export default AddExpenseForm
