const Category = require('./category.model')
const { sendError, sendMessage, MESSAGES } = require('../../utils/http')
const { toObjectId } = require('../../utils/objectId')
const {
  TYPES,
  keyOf,
  isDuplicateKey,
  syncCategories,
  usageCounts,
  relabel,
} = require('./category.service')

const publicCategory = (c, count = 0) => ({
  id: c._id,
  type: c.type,
  name: c.name,
  color: c.color ?? null,
  icon: c.icon ?? null,
  count,
})

const conflict = (res, name) =>
  sendError(res, 409, `A category named "${name}" already exists`)

exports.listCategories = async (req, res, next) => {
  try {
    const userId = toObjectId(req.user?.id)
    if (!userId) return sendError(res, 401, MESSAGES.signIn)
    const types = req.valid.query.type
      ? [req.valid.query.type]
      : Object.keys(TYPES)
    const items = []
    for (const type of types) {
      await syncCategories(userId, type)
      const [rows, counts] = await Promise.all([
        Category.find({ userId, type }).sort({ nameKey: 1 }).lean(),
        usageCounts(userId, type),
      ])
      rows.forEach((c) => items.push(publicCategory(c, counts.get(c.nameKey))))
    }
    res.json({ items })
  } catch (e) {
    next(e)
  }
}

exports.createCategory = async (req, res, next) => {
  try {
    const userId = toObjectId(req.user?.id)
    if (!userId) return sendError(res, 401, MESSAGES.signIn)
    const { type, name, color, icon } = req.valid.body
    try {
      const doc = await Category.create({
        userId,
        type,
        name,
        nameKey: keyOf(name),
        color: color ?? null,
        icon: icon ?? null,
      })
      res.status(201).json(publicCategory(doc.toObject()))
    } catch (e) {
      if (isDuplicateKey(e)) return conflict(res, name)
      throw e
    }
  } catch (e) {
    next(e)
  }
}

exports.updateCategory = async (req, res, next) => {
  try {
    const userId = toObjectId(req.user?.id)
    const _id = toObjectId(req.params?.id)
    if (!userId || !_id) {
      return sendError(res, 404, "We couldn't find that category")
    }
    const existing = await Category.findOne({ _id, userId }).lean()
    if (!existing) return sendError(res, 404, "We couldn't find that category")

    const { name, color, icon } = req.valid.body
    const patch = {}
    if (color !== undefined) patch.color = color
    if (icon !== undefined) patch.icon = icon

    const renamed = name !== undefined && name !== existing.name
    if (renamed) {
      const nameKey = keyOf(name)
      // Only a different category with that name is a clash ("food" -> "Food" is fine).
      const clash =
        nameKey !== existing.nameKey &&
        (await Category.exists({ userId, type: existing.type, nameKey }))
      if (clash) return conflict(res, name)
      patch.name = name
      patch.nameKey = nameKey
    }

    let doc
    try {
      doc = await Category.findOneAndUpdate(
        { _id, userId },
        { $set: patch },
        { returnDocument: 'after' }
      ).lean()
    } catch (e) {
      if (isDuplicateKey(e)) return conflict(res, name)
      throw e
    }
    // Past transactions (and the budget) follow the new name.
    if (renamed) await relabel(userId, doc.type, existing, doc)
    res.json(publicCategory(doc))
  } catch (e) {
    next(e)
  }
}

// Folds `id` into `into`: its transactions and budget move over, then it is removed.
exports.mergeCategory = async (req, res, next) => {
  try {
    const userId = toObjectId(req.user?.id)
    const _id = toObjectId(req.params?.id)
    const intoId = toObjectId(req.valid.body.into)
    if (!userId || !_id || !intoId) {
      return sendError(res, 404, "We couldn't find that category")
    }
    if (String(_id) === String(intoId)) {
      return sendError(res, 400, "Can't merge a category into itself")
    }
    const [from, to] = await Promise.all([
      Category.findOne({ _id, userId }).lean(),
      Category.findOne({ _id: intoId, userId }).lean(),
    ])
    if (!from || !to)
      return sendError(res, 404, "We couldn't find that category")
    if (from.type !== to.type) {
      return sendError(
        res,
        400,
        'Only categories of the same type can be merged'
      )
    }
    await relabel(userId, from.type, from, to)
    await Category.deleteOne({ _id, userId })
    res.json({ message: 'Categories merged', into: publicCategory(to) })
  } catch (e) {
    next(e)
  }
}

exports.deleteCategory = async (req, res, next) => {
  try {
    const userId = toObjectId(req.user?.id)
    const _id = toObjectId(req.params?.id)
    if (!userId || !_id) {
      return sendError(res, 404, "We couldn't find that category")
    }
    const category = await Category.findOne({ _id, userId }).lean()
    if (!category) return sendError(res, 404, "We couldn't find that category")
    const used =
      (await usageCounts(userId, category.type)).get(category.nameKey) ?? 0
    if (used > 0) {
      // Deleting would only be undone by the next sync, so ask for a merge instead.
      return sendError(
        res,
        409,
        `${used} transaction${used === 1 ? '' : 's'} use this category. Merge it into another one instead.`
      )
    }
    await Category.deleteOne({ _id, userId })
    sendMessage(res, 'Category deleted successfully')
  } catch (e) {
    next(e)
  }
}
