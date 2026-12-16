const Group = require('./group.model')
const Income = require('../income/income.model')
const Expense = require('../expense/expense.model')
const { fromCents } = require('../../utils/money')
const { toObjectId } = require('../../utils/objectId')

const BREAKDOWN_LIMIT = 8

const { keyOf } = require('../../utils/nameKey')

// Does this group exist and belong to the user? (Transactions may only be tagged
// with the caller's own groups.)
const ownsGroup = async (userId, id) => {
  const _id = toObjectId(String(id))
  return _id ? Boolean(await Group.exists({ _id, userId })) : false
}

const totalsPipeline = (userId, ids) => [
  { $match: { userId, groupId: { $in: ids } } },
  {
    $group: {
      _id: '$groupId',
      cents: { $sum: '$amountCents' },
      count: { $sum: 1 },
      last: { $max: '$date' },
    },
  },
]

const publicGroup = (g, inc, exp) => {
  const incomeCents = inc?.cents ?? 0
  const expenseCents = exp?.cents ?? 0
  const lastActivity = [inc?.last, exp?.last]
    .filter(Boolean)
    .sort((a, b) => b - a)[0]
  return {
    id: g._id,
    name: g.name,
    kind: g.kind,
    icon: g.icon ?? null,
    color: g.color ?? null,
    startDate: g.startDate ?? null,
    endDate: g.endDate ?? null,
    income: fromCents(incomeCents),
    expense: fromCents(expenseCents),
    net: fromCents(incomeCents - expenseCents),
    count: (inc?.count ?? 0) + (exp?.count ?? 0),
    lastActivity: lastActivity ?? null,
    createdAt: g.createdAt,
  }
}

// Every group with its totals, most recently active first.
const listGroups = async (userId, { limit } = {}) => {
  const groups = await Group.find({ userId }).lean()
  if (!groups.length) return []
  const ids = groups.map((g) => g._id)
  const [inc, exp] = await Promise.all([
    Income.aggregate(totalsPipeline(userId, ids)),
    Expense.aggregate(totalsPipeline(userId, ids)),
  ])
  const byId = (rows) => new Map(rows.map((r) => [String(r._id), r]))
  const i = byId(inc)
  const e = byId(exp)
  const items = groups
    .map((g) => publicGroup(g, i.get(String(g._id)), e.get(String(g._id))))
    .sort(
      (a, b) =>
        new Date(b.lastActivity ?? b.createdAt) -
        new Date(a.lastActivity ?? a.createdAt)
    )
  return limit ? items.slice(0, limit) : items
}

const breakdown = (Model, userId, groupId, field) =>
  Model.aggregate([
    { $match: { userId, groupId } },
    {
      $group: {
        _id: `$${field}`,
        cents: { $sum: '$amountCents' },
        count: { $sum: 1 },
        icon: { $last: '$icon' },
      },
    },
    { $sort: { cents: -1 } },
    { $limit: BREAKDOWN_LIMIT },
  ]).then((rows) =>
    rows.map((r) => ({
      name: r._id || 'Other',
      icon: r.icon ?? null,
      amount: fromCents(r.cents),
      count: r.count,
    }))
  )

// The three largest expenses, shaped like the month view's `biggest`.
const biggestExpenses = (userId, groupId) =>
  Expense.find({ userId, groupId })
    .sort({ amountCents: -1 })
    .limit(3)
    .select('category amountCents date icon note')
    .lean()
    .then((rows) =>
      rows.map((r) => ({
        _id: r._id,
        category: r.category,
        icon: r.icon ?? null,
        date: r.date,
        note: r.note ?? null,
        amount: fromCents(r.amountCents),
      }))
    )

// One group with its totals and where the money went / came from.
const groupDetail = async (userId, group) => {
  const [inc, exp, expenseByCategory, incomeBySource, biggest] =
    await Promise.all([
      Income.aggregate(totalsPipeline(userId, [group._id])),
      Expense.aggregate(totalsPipeline(userId, [group._id])),
      breakdown(Expense, userId, group._id, 'category'),
      breakdown(Income, userId, group._id, 'source'),
      biggestExpenses(userId, group._id),
    ])
  return {
    ...publicGroup(group, inc[0], exp[0]),
    expenseByCategory,
    incomeBySource,
    biggest,
  }
}

module.exports = { keyOf, ownsGroup, listGroups, groupDetail }
