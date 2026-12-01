const mongoose = require('mongoose')
const Budget = require('./budget.model')
const Expense = require('../expense/expense.model')
const { fromCents } = require('../../utils/money')
const { monthKey } = require('../../utils/timezone')

const DAY = 24 * 60 * 60 * 1000
const MAX_BUDGETS = 50

const toObjectId = (id) =>
  typeof id === 'string' && mongoose.isValidObjectId(id)
    ? new mongoose.Types.ObjectId(id)
    : null

const publicBudget = (b, spentCents = 0) => ({
  id: b._id,
  category: b.category,
  limit: fromCents(b.limitCents),
  spent: fromCents(spentCents),
})

// This month's spend per category (lowercased key), in the user's timezone.
const spentThisMonth = async (userId, tz) => {
  const month = monthKey(tz)
  const rows = await Expense.aggregate([
    // 40 days always covers the current calendar month, whatever the zone.
    { $match: { userId, date: { $gte: new Date(Date.now() - 40 * DAY) } } },
    {
      $group: {
        _id: {
          month: {
            $dateToString: { format: '%Y-%m', date: '$date', timezone: tz },
          },
          key: { $toLower: '$category' },
        },
        total: { $sum: '$amountCents' },
      },
    },
    { $match: { '_id.month': month } },
  ])
  return new Map(rows.map((r) => [r._id.key, r.total]))
}

exports.listBudgets = async (req, res, next) => {
  try {
    const userId = toObjectId(req.user?.id)
    if (!userId) return res.status(401).json({ message: 'Unauthorized' })
    const { tz } = req.valid.query
    const [budgets, spent] = await Promise.all([
      Budget.find({ userId: { $eq: userId } })
        .sort({ category: 1 })
        .lean(),
      spentThisMonth(userId, tz),
    ])
    res.json({
      month: monthKey(tz),
      budgets: budgets.map((b) => publicBudget(b, spent.get(b.categoryKey))),
    })
  } catch (e) {
    next(e)
  }
}

// Create or update the budget for a category (idempotent per category).
exports.upsertBudget = async (req, res, next) => {
  try {
    const userId = toObjectId(req.user?.id)
    if (!userId) return res.status(401).json({ message: 'Unauthorized' })
    const { category, categoryKey, limitCents } = req.valid.body
    const existing = await Budget.countDocuments({ userId: { $eq: userId } })
    if (existing >= MAX_BUDGETS) {
      const has = await Budget.exists({
        userId: { $eq: userId },
        categoryKey: { $eq: categoryKey },
      })
      if (!has) {
        return res
          .status(400)
          .json({ message: `You can have up to ${MAX_BUDGETS} budgets` })
      }
    }
    const doc = await Budget.findOneAndUpdate(
      { userId: { $eq: userId }, categoryKey: { $eq: categoryKey } },
      { userId, category, categoryKey, limitCents },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
    ).lean()
    res.status(200).json(publicBudget(doc))
  } catch (e) {
    next(e)
  }
}

exports.deleteBudget = async (req, res, next) => {
  try {
    const userId = toObjectId(req.user?.id)
    const _id = toObjectId(req.params?.id)
    if (!userId || !_id) {
      return res.status(404).json({ message: 'Budget not found' })
    }
    const deleted = await Budget.findOneAndDelete({
      _id: { $eq: _id },
      userId: { $eq: userId },
    }).lean()
    if (!deleted) return res.status(404).json({ message: 'Budget not found' })
    res.json({ message: 'Budget deleted successfully' })
  } catch (e) {
    next(e)
  }
}
