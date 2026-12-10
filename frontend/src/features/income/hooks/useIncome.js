import { API_PATHS } from '@/shared/api'
import { useTransactions } from '@/features/transactions/hooks/useTransactions.js'

// Adding income (optimistic, queued offline). Listing, editing and deleting live in
// the combined Transactions screen.
export const useIncome = () => {
  const t = useTransactions({
    kind: 'income',
    nameField: 'source',
    nameLabel: 'Source',
    paths: { add: API_PATHS.INCOME.ADD_INCOME },
  })
  return { addIncome: t.add }
}
