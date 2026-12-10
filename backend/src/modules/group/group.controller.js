const Group = require('./group.model')
const Income = require('../income/income.model')
const Expense = require('../expense/expense.model')
const { sendError, sendMessage, MESSAGES } = require('../../utils/http')
const { toObjectId } = require('../../utils/objectId')
const { keyOf, listGroups, groupDetail } = require('./group.service')

const NOT_FOUND = "We couldn't find that trip or group"
const duplicate = (res, name) =>
  sendError(res, 409, `"${name}" already exists. Pick another name`)

const patch = (body) => {
  const set = {}
  for (const k of ['name', 'kind', 'icon', 'color']) {
    if (body[k] !== undefined) set[k] = body[k]
  }
  if (body.name !== undefined) set.nameKey = keyOf(body.name)
  for (const k of ['startDate', 'endDate']) {
    if (body[k] !== undefined) set[k] = body[k] ? new Date(body[k]) : null
  }
  return set
}

exports.list = async (req, res, next) => {
  try {
    const userId = toObjectId(req.user?.id)
    if (!userId) return sendError(res, 401, MESSAGES.signIn)
    res.json({ items: await listGroups(userId, req.valid.query) })
  } catch (e) {
    next(e)
  }
}

exports.get = async (req, res, next) => {
  try {
    const userId = toObjectId(req.user?.id)
    const _id = toObjectId(req.params.id)
    if (!userId || !_id) return sendError(res, 404, NOT_FOUND)
    const group = await Group.findOne({ _id, userId }).lean()
    if (!group) return sendError(res, 404, NOT_FOUND)
    res.json(await groupDetail(userId, group))
  } catch (e) {
    next(e)
  }
}

exports.create = async (req, res, next) => {
  try {
    const userId = toObjectId(req.user?.id)
    if (!userId) return sendError(res, 401, MESSAGES.signIn)
    const { name } = req.valid.body
    try {
      const doc = await Group.create({
        userId,
        ...patch(req.valid.body),
        nameKey: keyOf(name),
      })
      res.status(201).json(await groupDetail(userId, doc.toObject()))
    } catch (e) {
      if (e?.code === 11000) return duplicate(res, name)
      throw e
    }
  } catch (e) {
    next(e)
  }
}

exports.update = async (req, res, next) => {
  try {
    const userId = toObjectId(req.user?.id)
    const _id = toObjectId(req.params.id)
    if (!userId || !_id) return sendError(res, 404, NOT_FOUND)
    try {
      const doc = await Group.findOneAndUpdate(
        { _id, userId },
        { $set: patch(req.valid.body) },
        { returnDocument: 'after' }
      ).lean()
      if (!doc) return sendError(res, 404, NOT_FOUND)
      res.json(await groupDetail(userId, doc))
    } catch (e) {
      if (e?.code === 11000) return duplicate(res, req.valid.body.name)
      throw e
    }
  } catch (e) {
    next(e)
  }
}

// Removes the group only; its income and expenses stay, just no longer tagged.
exports.remove = async (req, res, next) => {
  try {
    const userId = toObjectId(req.user?.id)
    const _id = toObjectId(req.params.id)
    if (!userId || !_id) return sendError(res, 404, NOT_FOUND)
    const deleted = await Group.findOneAndDelete({ _id, userId }).lean()
    if (!deleted) return sendError(res, 404, NOT_FOUND)
    await Promise.all(
      [Income, Expense].map((M) =>
        M.updateMany({ userId, groupId: _id }, { $unset: { groupId: '' } })
      )
    )
    sendMessage(res, 'Deleted. Its transactions were kept')
  } catch (e) {
    next(e)
  }
}
