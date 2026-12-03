const Category = require('./category.model')
const Income = require('../income/income.model')
const Expense = require('../expense/expense.model')
const Budget = require('../budget/budget.model')
const Recurring = require('../recurring/recurring.model')
const defaults = require('./category.defaults')
const { escapeRegex } = require('../transactions/transaction.query')

const MAX_NAME = 100

// Which transaction collection and field each category type lives in.
const TYPES = {
  income: { Model: Income, field: 'source' },
  expense: { Model: Expense, field: 'category', hasBudgets: true },
}

const keyOf = (name) => name.trim().toLowerCase()

// Case-insensitive exact match on a transaction's name field.
const exactName = (name) => ({
  $regex: `^${escapeRegex(name.trim())}$`,
  $options: 'i',
})

const isDuplicateKey = (e) => e?.code === 11000

// Returns the stored name for `name` (so "food" becomes "Food"), creating the
// category if it is new. Never fails the caller: on a DB problem the typed name
// is used as it is.
const canonicalName = async (userId, type, name) => {
  const trimmed = String(name ?? '').trim()
  if (!trimmed) return trimmed
  const nameKey = keyOf(trimmed)
  try {
    const found = await Category.findOne({
      userId: { $eq: userId },
      type: { $eq: type },
      nameKey: { $eq: nameKey },
    }).lean()
    if (found) return found.name
    await Category.create({ userId, type, name: trimmed, nameKey })
    return trimmed
  } catch (e) {
    if (isDuplicateKey(e)) {
      const winner = await Category.findOne({
        userId: { $eq: userId },
        type: { $eq: type },
        nameKey: { $eq: nameKey },
      }).lean()
      if (winner) return winner.name
    }
    console.error('Category lookup failed:', e)
    return trimmed
  }
}

// Makes the list complete: starter set for a brand-new user, plus a category for
// every name already used by a transaction.
const syncCategories = async (userId, type) => {
  const { Model, field } = TYPES[type]
  const [used, existing] = await Promise.all([
    Model.distinct(field, { userId }),
    Category.find({ userId, type }).select('nameKey').lean(),
  ])
  const have = new Set(existing.map((c) => c.nameKey))
  const docs = []
  const add = (name, color = null, icon = null) => {
    const clean = String(name ?? '').trim()
    const nameKey = keyOf(clean)
    if (!clean || clean.length > MAX_NAME || have.has(nameKey)) return
    have.add(nameKey)
    docs.push({ userId, type, name: clean, nameKey, color, icon })
  }
  if (!existing.length) {
    defaults[type].forEach(([name, color, icon]) => add(name, color, icon))
  }
  used.forEach((name) => add(name))
  if (!docs.length) return
  try {
    await Category.insertMany(docs, { ordered: false })
  } catch (e) {
    // A parallel request inserted some of them first: fine.
    if (!isDuplicateKey(e) && e?.writeErrors?.some((w) => w.code !== 11000)) {
      throw e
    }
  }
}

// Number of transactions per category, keyed by lowercased name.
const usageCounts = async (userId, type) => {
  const { Model, field } = TYPES[type]
  const rows = await Model.aggregate([
    { $match: { userId } },
    { $group: { _id: { $toLower: `$${field}` }, count: { $sum: 1 } } },
  ])
  return new Map(rows.map((r) => [r._id, r.count]))
}

// Re-labels every transaction (and the budget, for expenses) of `from` as `to`.
// With `mergeBudgets`, when both names have a budget the target's is kept.
const relabel = async (userId, type, from, to) => {
  const { Model, field, hasBudgets } = TYPES[type]
  await Model.updateMany(
    { userId, [field]: exactName(from.name) },
    { $set: { [field]: to.name } }
  )
  // Recurring rules create rows by name, so they follow the rename too.
  await Recurring.updateMany(
    { userId, type, name: exactName(from.name) },
    { $set: { name: to.name } }
  )
  if (!hasBudgets) return
  if (from.nameKey === to.nameKey) {
    // Only the capitalisation changed: keep the same budget, update its label.
    await Budget.updateOne(
      { userId, categoryKey: to.nameKey },
      { $set: { category: to.name } }
    )
    return
  }
  const source = await Budget.findOne({ userId, categoryKey: from.nameKey })
  if (!source) return
  const target = await Budget.findOne({ userId, categoryKey: to.nameKey })
  if (target) {
    await source.deleteOne() // the target's limit wins
  } else {
    await Budget.updateOne(
      { _id: source._id },
      { $set: { category: to.name, categoryKey: to.nameKey } }
    )
  }
}

module.exports = {
  TYPES,
  keyOf,
  exactName,
  isDuplicateKey,
  canonicalName,
  syncCategories,
  usageCounts,
  relabel,
}
