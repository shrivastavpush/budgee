import TransactionForm from '@/shared/ui/TransactionForm.jsx'

const AddIncomeForm = ({ onAddIncome, initialData }) => (
  <TransactionForm
    kind="income"
    initialData={initialData}
    onSubmit={onAddIncome}
  />
)

export default AddIncomeForm
