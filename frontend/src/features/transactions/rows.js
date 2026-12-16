// One shape for a transaction row, so every list (Transactions, a trip's page) shows
// the same things: icon, name, date and note, amount.
// `type` is 'income' | 'expense'; `t` is the API row (name comes from source/category).
export const toRow = (t, type) => ({
  id: t._id,
  title: t.name ?? t.category ?? t.source,
  icon: t.icon,
  date: t.date,
  note: t.note,
  amount: t.amount,
  type,
  pending: t.pending,
  queued: t.queued,
  raw: t,
})
