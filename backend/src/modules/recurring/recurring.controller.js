const mongoose = require('mongoose')
const Recurring = require('./recurring.model')
const { materializeDue } = require('./recurring.catchup')
const { fromCents } = require('../../utils/money')
const { nextOccurrence, toUtcDay } = require('../../utils/recurrence')

const MAX_RULES = 50

const toObjectId = (id) =>
  typeof id === 'string' && mongoose.isValidObjectId(id)
    ? new mongoose.Types.ObjectId(id)
    : null

const publicRule = (r) => ({
  id: r._id,
  type: r.type,
  name: r.name,
  icon: r.icon || null,
  amount: fromCents(r.amountCents),
  frequency: r.frequency,
  nextRunAt: r.nextRunAt,
  endDate: r.endDate,
  active: r.active,
})

const listRules = (userId) =>
  Recurring.find({ userId: { $eq: userId } })
    .sort({ active: -1, nextRunAt: 1 })
    .lean()

exports.listRecurring = async (req, res, next) => {
  try {
    const userId = toObjectId(req.user?.id)
    if (!userId) return res.status(401).json({ message: 'Unauthorized' })
    // Opening the page also creates anything that came due while away.
    const created = await materializeDue(userId)
    const rules = await listRules(userId)
    res.json({ created, items: rules.map(publicRule) })
  } catch (e) {
    next(e)
  }
}

exports.createRecurring = async (req, res, next) => {
  try {
    const userId = toObjectId(req.user?.id)
    if (!userId) return res.status(401).json({ message: 'Unauthorized' })
    if (
      (await Recurring.countDocuments({ userId: { $eq: userId } })) >= MAX_RULES
    ) {
      return res
        .status(400)
        .json({ message: `You can have up to ${MAX_RULES} recurring items` })
    }
    const doc = await Recurring.create({ userId, ...req.valid.body })
    // A rule starting today shows up immediately.
    const created = await materializeDue(userId)
    const fresh = await Recurring.findById(doc._id).lean()
    res.status(201).json({ created, item: publicRule(fresh) })
  } catch (e) {
    next(e)
  }
}

exports.updateRecurring = async (req, res, next) => {
  try {
    const userId = toObjectId(req.user?.id)
    const _id = toObjectId(req.params?.id)
    if (!userId || !_id) {
      return res.status(404).json({ message: 'Recurring item not found' })
    }
    const existing = await Recurring.findOne({
      _id: { $eq: _id },
      userId: { $eq: userId },
    }).lean()
    if (!existing) {
      return res.status(404).json({ message: 'Recurring item not found' })
    }

    const patch = { ...req.valid.body }
    // Resuming after a pause must not backfill the paused period: skip ahead.
    if (patch.active === true && !existing.active) {
      const today = toUtcDay(new Date())
      let next = existing.nextRunAt
      for (let i = 0; next < today && i < 1000; i++) {
        next = nextOccurrence(
          next,
          patch.frequency ?? existing.frequency,
          existing.anchorDay
        )
      }
      patch.nextRunAt = next
    }

    const doc = await Recurring.findOneAndUpdate(
      { _id: { $eq: _id }, userId: { $eq: userId } },
      { $set: patch },
      { returnDocument: 'after' }
    ).lean()
    const created = patch.active === true ? await materializeDue(userId) : 0
    res.json({ created, item: publicRule(doc) })
  } catch (e) {
    next(e)
  }
}

exports.deleteRecurring = async (req, res, next) => {
  try {
    const userId = toObjectId(req.user?.id)
    const _id = toObjectId(req.params?.id)
    if (!userId || !_id) {
      return res.status(404).json({ message: 'Recurring item not found' })
    }
    const deleted = await Recurring.findOneAndDelete({
      _id: { $eq: _id },
      userId: { $eq: userId },
    }).lean()
    if (!deleted) {
      return res.status(404).json({ message: 'Recurring item not found' })
    }
    // Rows it already created stay: they are real history.
    res.json({ message: 'Recurring item deleted successfully' })
  } catch (e) {
    next(e)
  }
}
