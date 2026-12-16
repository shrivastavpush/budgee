const Recurring = require('./recurring.model')
const { canonicalName } = require('../category/category.service')
const { sendError, sendMessage, MESSAGES } = require('../../utils/http')
const { materializeDue } = require('./recurring.catchup')
const { toObjectId } = require('../../utils/objectId')
const { fromCents } = require('../../utils/money')
const { nextOccurrence, toUtcDay } = require('../../utils/recurrence')
const { ownsGroup } = require('../group/group.service')

const MAX_RULES = 50

const publicRule = (r) => ({
  id: r._id,
  type: r.type,
  name: r.name,
  icon: r.icon || null,
  note: r.note ?? '',
  groupId: r.groupId ?? null,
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

exports.listRecurring = async (req, res) => {
  const userId = toObjectId(req.user?.id)
  if (!userId) return sendError(res, 401, MESSAGES.signIn)
  // Opening the page also creates anything that came due while away.
  const created = await materializeDue(userId)
  const rules = await listRules(userId)
  res.json({ created, items: rules.map(publicRule) })
}

exports.createRecurring = async (req, res) => {
  const userId = toObjectId(req.user?.id)
  if (!userId) return sendError(res, 401, MESSAGES.signIn)
  if (
    (await Recurring.countDocuments({ userId: { $eq: userId } })) >= MAX_RULES
  ) {
    return sendError(
      res,
      400,
      `You can have up to ${MAX_RULES} recurring items`
    )
  }
  if (
    req.valid.body.groupId &&
    !(await ownsGroup(userId, req.valid.body.groupId))
  ) {
    return sendError(res, 404, "We couldn't find that trip or group")
  }
  // Same spelling as the category list ("food" -> "Food"); new names join it.
  const name = await canonicalName(
    userId,
    req.valid.body.type,
    req.valid.body.name
  )
  const doc = await Recurring.create({ userId, ...req.valid.body, name })
  // A rule starting today shows up immediately.
  const created = await materializeDue(userId)
  const fresh = await Recurring.findById(doc._id).lean()
  res.status(201).json({ created, item: publicRule(fresh) })
}

exports.updateRecurring = async (req, res) => {
  const userId = toObjectId(req.user?.id)
  const _id = toObjectId(req.params?.id)
  if (!userId || !_id) {
    return sendError(res, 404, "We couldn't find that recurring item")
  }
  const existing = await Recurring.findOne({
    _id: { $eq: _id },
    userId: { $eq: userId },
  }).lean()
  if (!existing) {
    return sendError(res, 404, "We couldn't find that recurring item")
  }

  const { groupId, ...rest } = req.valid.body
  if (groupId && !(await ownsGroup(userId, groupId))) {
    return sendError(res, 404, "We couldn't find that trip or group")
  }
  const patch = { ...rest, ...(groupId && { groupId }) }
  if (patch.name !== undefined) {
    patch.name = await canonicalName(userId, existing.type, patch.name)
  }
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
    { $set: patch, ...(groupId === null && { $unset: { groupId: '' } }) },
    { returnDocument: 'after' }
  ).lean()
  const created = patch.active === true ? await materializeDue(userId) : 0
  res.json({ created, item: publicRule(doc) })
}

exports.deleteRecurring = async (req, res) => {
  const userId = toObjectId(req.user?.id)
  const _id = toObjectId(req.params?.id)
  if (!userId || !_id) {
    return sendError(res, 404, "We couldn't find that recurring item")
  }
  const deleted = await Recurring.findOneAndDelete({
    _id: { $eq: _id },
    userId: { $eq: userId },
  }).lean()
  if (!deleted) {
    return sendError(res, 404, "We couldn't find that recurring item")
  }
  // Rows it already created stay: they are real history.
  sendMessage(res, 'Recurring item deleted successfully')
}
