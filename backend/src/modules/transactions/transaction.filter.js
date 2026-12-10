const sanitize = require('mongo-sanitize')
const { exactName } = require('../category/category.service')
const { toObjectId } = require('../../utils/objectId')
const { parseTransactionDate, escapeRegex } = require('./transaction.query')

// Optional ?from=YYYY-MM-DD&to=YYYY-MM-DD (both inclusive). null when invalid.
const parseRange = (query) => {
  const range = {}
  const fromRaw = sanitize(query.from)
  const toRaw = sanitize(query.to)
  if (fromRaw !== undefined) {
    const from = parseTransactionDate(fromRaw)
    if (!from) return null
    range.$gte = from
  }
  if (toRaw !== undefined) {
    const to = parseTransactionDate(toRaw)
    if (!to) return null
    if (typeof toRaw === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(toRaw)) {
      to.setUTCHours(23, 59, 59, 999)
    }
    range.$lte = to
  }
  if (range.$gte && range.$lte && range.$gte > range.$lte) return null
  return range
}

// The Mongo filter for a list query on one collection. `field` is its name field
// ('source' | 'category'). Returns { filter } or { error } (a message for a 400).
const buildListFilter = (userId, query, field) => {
  const range = parseRange(query)
  if (!range) return { error: 'Choose a valid date range' }
  const filter = { userId: { $eq: userId } }
  if (Object.keys(range).length) filter.date = range
  if (query.groupId) filter.groupId = { $eq: toObjectId(query.groupId) }
  // q is escaped, so it can only ever match literally (no regex injection).
  const nameFilters = []
  if (query.q) {
    const text = { $regex: escapeRegex(query.q), $options: 'i' }
    nameFilters.push({ $or: [{ [field]: text }, { note: text }] })
  }
  if (query.category) nameFilters.push({ [field]: exactName(query.category) })
  if (nameFilters.length) filter.$and = nameFilters
  if (query.min !== undefined || query.max !== undefined) {
    filter.amountCents = {}
    if (query.min !== undefined) filter.amountCents.$gte = query.min
    if (query.max !== undefined) filter.amountCents.$lte = query.max
    if (
      filter.amountCents.$gte !== undefined &&
      filter.amountCents.$lte !== undefined &&
      filter.amountCents.$gte > filter.amountCents.$lte
    ) {
      return { error: "The minimum amount can't be higher than the maximum" }
    }
  }
  return { filter }
}

module.exports = { parseRange, buildListFilter }
