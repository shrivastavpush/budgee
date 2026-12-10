import TransactionForm from '@/features/transactions/components/TransactionForm.jsx'

const AddIncomeForm = ({ onAddIncome, initialData }) => (
  <TransactionForm
    kind="income"
    initialData={initialData}
    onSubmit={onAddIncome}
  />
)

export default AddIncomeForm
