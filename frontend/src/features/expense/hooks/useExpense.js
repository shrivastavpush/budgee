import { API_PATHS } from '@/shared/api'
import { useTransactions } from '@/features/transactions/hooks/useTransactions.js'

// Adding an expense (optimistic, queued offline). Listing, editing and deleting live in
// the combined Transactions screen.
export const useExpense = () => {
  const t = useTransactions({
    kind: 'expense',
    nameField: 'category',
    nameLabel: 'Category',
    paths: { add: API_PATHS.EXPENSE.ADD_EXPENSE },
  })
  return { addExpense: t.add }
}
