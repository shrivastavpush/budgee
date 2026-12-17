import { useAddTransaction } from '@/features/transactions/hooks/useAddTransaction.js'

// Adding expense (optimistic, queued offline). Listing, editing and deleting live in
// the combined Transactions screen.
export const useExpense = () => ({ addExpense: useAddTransaction('expense') })
