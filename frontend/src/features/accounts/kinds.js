// Account types. `liability` ones are money you owe and subtract from net worth.
export const KINDS = [
  { value: 'bank', label: 'Bank account' },
  { value: 'cash', label: 'Cash' },
  { value: 'wallet', label: 'Wallet / UPI' },
  { value: 'investment', label: 'Investments' },
  { value: 'credit', label: 'Credit card (amount owed)', liability: true },
  { value: 'loan', label: 'Loan (amount owed)', liability: true },
]

// "Credit card (amount owed)" -> "Credit card" for list rows.
export const kindLabel = (value) =>
  (KINDS.find((k) => k.value === value)?.label ?? value).replace(/ \(.*\)/, '')
