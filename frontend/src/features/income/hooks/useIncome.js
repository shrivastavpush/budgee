import { KINDS } from '@/features/transactions/kinds'
import { useTransactions } from '@/features/transactions/hooks/useTransactions.js'

// Adding income (optimistic, queued offline). Listing, editing and deleting live in
// the combined Transactions screen.
export const useIncome = () => {
  const { nameField, nameLabel, paths } = KINDS.income
  const t = useTransactions({ kind: 'income', nameField, nameLabel, paths })
  return { addIncome: t.add }
}
