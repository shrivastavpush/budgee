const parseTransactionDate = (date) => {
  // new Date(null) is the epoch and new Date(true) is 1ms: reject non string/number input.
  if (typeof date !== 'string' && typeof date !== 'number') return null
  const value = new Date(date)
  if (Number.isNaN(value.getTime())) return null
  return value
}

module.exports = {
  parseTransactionDate,
}
