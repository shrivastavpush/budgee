const parseTransactionDate = (date) => {
  // new Date(null) is the epoch and new Date(true) is 1ms: reject non string/number input.
  if (typeof date !== 'string' && typeof date !== 'number') return null
  const value = new Date(date)
  if (Number.isNaN(value.getTime())) return null
  return value
}

// Escape user text for use inside a RegExp (search must match literally).
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const SORTS = {
  newest: { date: -1, _id: -1 },
  oldest: { date: 1, _id: 1 },
  highest: { amountCents: -1, _id: -1 },
  lowest: { amountCents: 1, _id: 1 },
}

module.exports = {
  parseTransactionDate,
  escapeRegex,
  SORTS,
}
