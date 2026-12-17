const { toObjectId } = require('../../utils/objectId')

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

// Keyset ("cursor") paging: the next page starts right after the last row seen, so
// rows added or deleted while scrolling never shift, repeat or skip anything.
// The cursor is opaque to clients: base64url of { v: sort value, id: row _id }.
const sortField = (sort) => Object.keys(SORTS[sort])[0]

const encodeCursor = (row, sort) =>
  Buffer.from(
    JSON.stringify({
      v: sortField(sort) === 'date' ? row.date.toISOString() : row.amountCents,
      id: String(row._id),
    })
  ).toString('base64url')

// Returns a $match for the rows after the cursor, or null when it is malformed.
const cursorFilter = (cursor, sort) => {
  let parsed
  try {
    parsed = JSON.parse(Buffer.from(cursor, 'base64url').toString())
  } catch {
    return null
  }
  const id = toObjectId(parsed?.id)
  const field = sortField(sort)
  const value = field === 'date' ? parseTransactionDate(parsed?.v) : parsed?.v
  if (!id || value == null || (field !== 'date' && !Number.isInteger(value)))
    return null
  const op = SORTS[sort][field] === -1 ? '$lt' : '$gt' // _id runs the same way
  return {
    $or: [{ [field]: { [op]: value } }, { [field]: value, _id: { [op]: id } }],
  }
}

module.exports = {
  parseTransactionDate,
  escapeRegex,
  SORTS,
  encodeCursor,
  cursorFilter,
}
