const Allowance = require('./allowance.model')
const Expense = require('../expense/expense.model')
const { computeAllowance } = require('./allowance.logic')
const { dayKey } = require('../../utils/timezone')
const { fromCents } = require('../../utils/money')
const { sendMessage } = require('../../utils/http')

const SLACK_MS = 36 * 60 * 60 * 1000 // a day in any zone is within 14h of UTC's

// Cents spent per calendar day (in the user's zone) across the period.
const spentByDay = async (userId, { startDate, endDate }, tz) => {
  const rows = await Expense.aggregate([
    {
      $match: {
        userId: userId,
        date: {
          $gte: new Date(Date.parse(startDate) - SLACK_MS),
          $lt: new Date(Date.parse(endDate) + 24 * 36e5 + SLACK_MS),
        },
      },
    },
    {
      $group: {
        _id: {
          $dateToString: { format: '%Y-%m-%d', date: '$date', timezone: tz },
        },
        cents: { $sum: '$amountCents' },
      },
    },
  ])
  return Object.fromEntries(rows.map((r) => [r._id, r.cents]))
}

const present = async (userId, doc, tz) => {
  if (!doc) return { configured: false }
  const a = computeAllowance({
    amountCents: doc.amountCents,
    startDate: doc.startDate,
    endDate: doc.endDate,
    today: dayKey(tz),
    spentByDay: await spentByDay(userId, doc, tz),
  })
  return {
    configured: true,
    state: a.state,
    budget: fromCents(doc.amountCents),
    startDate: doc.startDate,
    endDate: doc.endDate,
    totalDays: a.totalDays,
    daysLeft: a.daysLeft,
    spent: fromCents(a.spentCents),
    left: fromCents(a.leftCents),
    todayLimit: fromCents(a.todayLimitCents),
    todaySpent: fromCents(a.spentTodayCents),
    todayLeft: fromCents(a.todayLeftCents),
  }
}

exports.getAllowance = async (req, res) => {
  const doc = await Allowance.findOne({ userId: { $eq: req.userId } }).lean()
  res.json(await present(req.userId, doc, req.valid.query.tz))
}

exports.putAllowance = async (req, res) => {
  const doc = await Allowance.findOneAndUpdate(
    { userId: { $eq: req.userId } },
    { $set: req.valid.body },
    { upsert: true, returnDocument: 'after', runValidators: true }
  ).lean()
  res.json(await present(req.userId, doc, req.valid.query.tz))
}

exports.deleteAllowance = async (req, res) => {
  await Allowance.deleteOne({ userId: { $eq: req.userId } })
  sendMessage(res, 'Budget removed')
}
