const { z } = require('zod')
const { sendError } = require('../../utils/http')
const { fromCents, serializeTransaction } = require('../../utils/money')
const { catchUp } = require('../recurring/recurring.catchup')
const { TYPES } = require('../category/category.service')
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
    pagination: {
      total,
      page,
      limit,
      pages: Math.max(Math.ceil(total / limit), 1),
    },
    summary: {
      income: fromCents(income),
      expense: fromCents(expense),
      net: fromCents(income - expense),
      totalAmount: fromCents(shown),
    },
  })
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

module.exports = { getAll, overview, allListQuery }
