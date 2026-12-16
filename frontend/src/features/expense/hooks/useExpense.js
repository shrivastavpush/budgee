import { KINDS } from '@/features/transactions/kinds'
import { useTransactions } from '@/features/transactions/hooks/useTransactions.js'

// Adding expense (optimistic, queued offline). Listing, editing and deleting live in
// the combined Transactions screen.
export const useExpense = () => {
  const { nameField, nameLabel, paths } = KINDS.expense
  const t = useTransactions({ kind: 'expense', nameField, nameLabel, paths })
  return { addExpense: t.add }
}
