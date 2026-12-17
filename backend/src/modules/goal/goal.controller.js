const Goal = require('./goal.model')
const { sendError, sendMessage } = require('../../utils/http')
const { fromCents, MAX_AMOUNT, toCents } = require('../../utils/money')
const { toObjectId } = require('../../utils/objectId')

const MAX_GOALS = 30
const MAX_SAVED_CENTS = toCents(MAX_AMOUNT)
const NOT_FOUND = "We couldn't find that goal"

const publicGoal = (g) => ({
  id: g._id,
  name: g.name,
  target: fromCents(g.targetCents),
  saved: fromCents(g.savedCents),
  deadline: g.deadline ? g.deadline.toISOString().slice(0, 10) : null,
  createdAt: g.createdAt,
})

const idOf = (req) => toObjectId(req.params?.id)

exports.listGoals = async (req, res) => {
  const goals = await Goal.find({ userId: { $eq: req.userId } })
    .sort({ createdAt: 1 })
    .lean()
  res.json({ items: goals.map(publicGoal) })
}

exports.createGoal = async (req, res) => {
  const userId = req.userId
  if ((await Goal.countDocuments({ userId: { $eq: userId } })) >= MAX_GOALS) {
    return sendError(res, 400, `You can add up to ${MAX_GOALS} goals`)
  }
  const goal = await Goal.create({ ...req.valid.body, userId })
  res.status(201).json(publicGoal(goal.toObject()))
}

exports.updateGoal = async (req, res) => {
  const _id = idOf(req)
  if (!_id) return sendError(res, 404, NOT_FOUND)
  const goal = await Goal.findOneAndUpdate(
    { _id: { $eq: _id }, userId: { $eq: req.userId } },
    { $set: req.valid.body },
    { returnDocument: 'after', runValidators: true }
  ).lean()
  if (!goal) return sendError(res, 404, NOT_FOUND)
  res.json(publicGoal(goal))
}

// One atomic update, so two taps can't push `saved` below 0 or past the cap.
exports.moveMoney = async (req, res) => {
  const _id = idOf(req)
  if (!_id) return sendError(res, 404, NOT_FOUND)
  const { amountCents, action } = req.valid.body
  const withdraw = action === 'withdraw'
  const goal = await Goal.findOneAndUpdate(
    {
      _id: { $eq: _id },
      userId: { $eq: req.userId },
      savedCents: withdraw
        ? { $gte: amountCents }
        : { $lte: MAX_SAVED_CENTS - amountCents },
    },
    { $inc: { savedCents: withdraw ? -amountCents : amountCents } },
    { returnDocument: 'after' }
  ).lean()
  if (goal) return res.json(publicGoal(goal))
  // No match: missing goal, or the amount doesn't fit. Say which.
  const exists = await Goal.exists({
    _id: { $eq: _id },
    userId: { $eq: req.userId },
  })
  if (!exists) return sendError(res, 404, NOT_FOUND)
  sendError(
    res,
    400,
    withdraw
      ? "You can't take out more than you've saved"
      : "That's more than a goal can hold"
  )
}

exports.deleteGoal = async (req, res) => {
  const _id = idOf(req)
  if (!_id) return sendError(res, 404, NOT_FOUND)
  const deleted = await Goal.findOneAndDelete({
    _id: { $eq: _id },
    userId: { $eq: req.userId },
  }).lean()
  if (!deleted) return sendError(res, 404, NOT_FOUND)
  sendMessage(res, 'Goal deleted successfully')
}
