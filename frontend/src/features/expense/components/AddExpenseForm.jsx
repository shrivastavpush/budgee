import TransactionForm from '../../../shared/ui/TransactionForm'

const AddExpenseForm = ({ onAddExpense, initialData }) => (
  <TransactionForm
    kind="expense"
    initialData={initialData}
    onSubmit={onAddExpense}
  />
)

export default AddExpenseForm
