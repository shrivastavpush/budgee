const { z } = require('zod')
const { sendError } = require('../../utils/http')
const { fromCents, serializeTransaction } = require('../../utils/money')
const { catchUp } = require('../recurring/recurring.catchup')
const { TYPES, canonicalName } = require('../category/category.service')
const { toObjectId } = require('../../utils/objectId')
const { SORTS, encodeCursor, cursorFilter } = require('./transaction.query')
const { buildListFilter } = require('./transaction.filter')
const { listQuery } = require('./transaction.schemas')

// One list over income and expenses together, for the Transactions screen.
const allListQuery = listQuery.extend({
  type: z.enum(['all', 'income', 'expense']).default('all'),
  // Opaque `nextCursor` from the previous response: continue after that row
  // (instead of `page`, which shifts when rows are added while scrolling).
  cursor: z.string().max(300).optional(),
})

// Act on several rows at once: delete them, or give them one category/source.
const MAX_BULK = 100
const bulkBody = z
  .object({
    action: z.enum(['delete', 'recategorize']),
    items: z
      .array(
        z.object({
          id: z.string().regex(/^[0-9a-f]{24}$/i, 'Invalid id'),
          type: z.enum(['income', 'expense']),
        })
      )
      .min(1, 'Select at least one transaction')
      .max(MAX_BULK, `Select up to ${MAX_BULK} transactions at a time`),
    category: z.string().trim().min(1).max(100).optional(),
  })
  .refine((v) => v.action !== 'recategorize' || v.category, {
    message: 'Choose a category',
    path: ['category'],
  })

const typesOf = (type) => (type === 'all' ? ['expense', 'income'] : [type])

// Tags each row with its type and a common `name` (category or source).
const tag = (type) => ({
  $addFields: { type: { $literal: type }, name: `$${TYPES[type].field}` },
})

// First collection's pipeline, with the second (if any) unioned in.
const unionPipeline = (userId, query, types) => {
  const stages = []
  for (const [i, type] of types.entries()) {
    const { filter, error } = buildListFilter(userId, query, TYPES[type].field)
    if (error) return { error }
    const part = [{ $match: filter }, tag(type)]
    if (i === 0) stages.push(...part)
    else
      stages.push({
        $unionWith: { coll: TYPES[type].Model.collection.name, pipeline: part },
      })
  }
  return { stages, Base: TYPES[types[0]].Model }
}

const getAll = async (req, res) => {
  const userId = req.userId
  await catchUp(userId)
  const query = req.valid.query
  const { page, limit, type } = query
  const built = unionPipeline(userId, query, typesOf(type))
  if (built.error) return sendError(res, 400, built.error)
  const { stages, Base } = built
  const after = query.cursor ? cursorFilter(query.cursor, query.sort) : null
  if (query.cursor && !after) return sendError(res, 400, 'Invalid cursor')
  const [rows, totalRows] = await Promise.all([
    Base.aggregate([
      ...stages,
      ...(after ? [{ $match: after }] : []),
      { $sort: SORTS[query.sort] },
      ...(after ? [] : [{ $skip: (page - 1) * limit }]),
      { $limit: limit + 1 }, // one extra row tells us whether there is a next page
    ]).allowDiskUse(true),
    Base.aggregate([
      ...stages,
      {
        $group: {
          _id: '$type',
          count: { $sum: 1 },
          cents: { $sum: '$amountCents' },
        },
      },
    ]),
  ])
  const hasMore = rows.length > limit
  const data = hasMore ? rows.slice(0, limit) : rows
  const nextCursor = hasMore
    ? encodeCursor(data[data.length - 1], query.sort)
    : null
  const by = Object.fromEntries(totalRows.map((r) => [r._id, r]))
  const income = by.income?.cents ?? 0
  const expense = by.expense?.cents ?? 0
  const total = (by.income?.count ?? 0) + (by.expense?.count ?? 0)
  // The figure for what is shown: that type's total, or the net for both.
  const shown =
    type === 'income' ? income : type === 'expense' ? expense : income - expense
  res.json({
    data: data.map(serializeTransaction),
    nextCursor,
    // `page`/`pages` describe page-based requests only; a cursor request has neither.
    pagination: {
      total,
      limit,
      ...(!query.cursor && {
        page,
        pages: Math.max(Math.ceil(total / limit), 1),
      }),
    },
    summary: {
      income: fromCents(income),
      expense: fromCents(expense),
      net: fromCents(income - expense),
      totalAmount: fromCents(shown),
    },
  })
}

// Only the caller's own rows can match (`userId` is part of every filter), so ids that
// belong to someone else are silently skipped. Returns how many rows changed.
const bulk = async (req, res) => {
  const userId = req.userId
  const { action, items, category } = req.valid.body
  const ids = { income: [], expense: [] }
  for (const { id, type } of items) ids[type].push(toObjectId(id))
  let count = 0
  for (const [type, list] of Object.entries(ids)) {
    if (!list.length) continue
    const { Model, field } = TYPES[type]
    const filter = { _id: { $in: list }, userId: { $eq: userId } }
    // Nothing of the caller's matches (stale selection, someone else's ids): do nothing,
    // and in particular don't create a category for it.
    const matched = await Model.countDocuments(filter)
    if (!matched) continue
    if (action === 'delete') {
      await Model.deleteMany(filter)
    } else {
      // Spelled like the saved category list; a new name joins it.
      const name = await canonicalName(userId, type, category)
      await Model.updateMany(filter, { $set: { [field]: name } })
    }
    count += matched
  }
  res.json({ count })
}

// Daily income and expense totals for the chart: [{ date, income, expense }].
const overview = async (req, res) => {
  const userId = req.userId
  await catchUp(userId)
  const { days, tz, from, to } = req.valid.query
  const date = from
    ? { $gte: new Date(from), $lte: new Date(`${to}T23:59:59.999Z`) }
    : { $gte: new Date(Date.now() - days * 24 * 60 * 60 * 1000) }
  const byDay = new Map()
  await Promise.all(
    Object.entries(TYPES).map(async ([type, { Model }]) => {
      const rows = await Model.aggregate([
        { $match: { userId: { $eq: userId }, date } },
        {
          $group: {
            _id: {
              $dateToString: {
                format: '%Y-%m-%d',
                date: '$date',
                timezone: tz,
              },
            },
            cents: { $sum: '$amountCents' },
          },
        },
      ])
      for (const r of rows) {
        const day = byDay.get(r._id) ?? { date: r._id, income: 0, expense: 0 }
        day[type] = fromCents(r.cents)
        byDay.set(r._id, day)
      }
    })
  )
  res.json([...byDay.values()].sort((a, b) => a.date.localeCompare(b.date)))
}

module.exports = { getAll, overview, bulk, bulkBody, allListQuery }
