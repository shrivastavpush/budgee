import TransactionForm from '@/features/transactions/components/TransactionForm.jsx'

const AddIncomeForm = ({ onAddIncome, initialData, defaultGroupId }) => (
  <TransactionForm
    kind="income"
    initialData={initialData}
    defaultGroupId={defaultGroupId}
    onSubmit={onAddIncome}
  />
)

export default AddIncomeForm
