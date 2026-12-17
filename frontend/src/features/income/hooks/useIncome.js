import { useAddTransaction } from '@/features/transactions/hooks/useAddTransaction.js'

// Adding income (optimistic, queued offline). Listing, editing and deleting live in
// the combined Transactions screen.
export const useIncome = () => ({ addIncome: useAddTransaction('income') })
