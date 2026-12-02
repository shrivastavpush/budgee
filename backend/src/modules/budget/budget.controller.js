const Budget = require('./budget.model')
const { canonicalName } = require('../category/category.service')
const { sendError, sendMessage, MESSAGES } = require('../../utils/http')
const Expense = require('../expense/expense.model')
const { fromCents } = require('../../utils/money')
const { DAY } = require('../../utils/recurrence')
const { toObjectId } = require('../../utils/objectId')
const { monthKey } = require('../../utils/timezone')

const MAX_BUDGETS = 50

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
    if (!userId) return sendError(res, 401, MESSAGES.signIn)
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
    if (!userId) return sendError(res, 401, MESSAGES.signIn)
    const { categoryKey, limitCents } = req.valid.body
    // Spelled like the expense category list; a new name joins it.
    const category = await canonicalName(
      userId,
      'expense',
      req.valid.body.category
    )
    const existing = await Budget.countDocuments({ userId: { $eq: userId } })
    if (existing >= MAX_BUDGETS) {
      const has = await Budget.exists({
        userId: { $eq: userId },
        categoryKey: { $eq: categoryKey },
      })
      if (!has) {
        return sendError(res, 400, `You can add up to ${MAX_BUDGETS} budgets`)
      }
    }
    const doc = await Budget.findOneAndUpdate(
      { userId: { $eq: userId }, categoryKey: { $eq: categoryKey } },
      { userId, category, categoryKey, limitCents },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
    ).lean()
    const spent = await spentThisMonth(userId, req.valid.query.tz)
    res.status(200).json(publicBudget(doc, spent.get(doc.categoryKey)))
  } catch (e) {
    next(e)
  }
}

exports.deleteBudget = async (req, res, next) => {
  try {
    const userId = toObjectId(req.user?.id)
    const _id = toObjectId(req.params?.id)
    if (!userId || !_id) {
      return sendError(res, 404, "We couldn't find that budget")
    }
    const deleted = await Budget.findOneAndDelete({
      _id: { $eq: _id },
      userId: { $eq: userId },
    }).lean()
    if (!deleted) return sendError(res, 404, "We couldn't find that budget")
    sendMessage(res, 'Budget deleted successfully')
  } catch (e) {
    next(e)
  }
}
