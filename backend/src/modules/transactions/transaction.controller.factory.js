const xlsx = require('xlsx')
const { sendError, sendMessage, MESSAGES } = require('../../utils/http')
const { catchUp } = require('../recurring/recurring.catchup')
const { toObjectId } = require('../../utils/objectId')
const { canonicalName, exactName } = require('../category/category.service')
const { ownsGroup } = require('../group/group.service')
const sanitize = require('mongo-sanitize')
const {
  parseTransactionDate,
  escapeRegex,
  SORTS,
} = require('./transaction.query')
const {
  fromCents,
  serializeTransaction,
  INR_EXCEL_FORMAT,
} = require('../../utils/money')

const MAX_EXPORT_ROWS = 50000
const GROUP_GONE = 'That trip or group no longer exists'

// Prevent spreadsheet formula injection in exported cells.
const safeCell = (v) =>
  typeof v === 'string' && /^[=+\-@\t\r]/.test(v) ? `'${v}` : v

/**
 * Builds CRUD + export handlers for a transaction model.
 * field: label field ('source' | 'category'); label/entity: display names.
 */
module.exports = ({ Model, field, label, entity, type }) => {
  // Stores the name the way the category list spells it, and adds new names to it.
  const withCanonicalName = async (userId, body) => ({
    ...body,
    [field]: await canonicalName(userId, type, body[field]),
  })

  const add = async (req, res, next) => {
    try {
      const userId = toObjectId(req.user?.id)
      if (!userId) return sendError(res, 401, MESSAGES.signIn)
      // req.valid.body is parsed by the route's schema (see transaction.schemas.js).
      const body = await withCanonicalName(userId, req.valid.body)
      if (body.groupId === null) delete body.groupId
      if (body.groupId && !(await ownsGroup(userId, body.groupId)))
        return sendError(res, 400, GROUP_GONE)
      const { clientId } = body
      // A retried offline write carries the same clientId: answer with the row
      // that already exists instead of adding a duplicate.
      if (clientId) {
        const existing = await Model.findOne({ userId, clientId })
        if (existing) return res.status(200).json(existing)
      }
      try {
        const doc = await Model.create({ userId, ...body })
        return res.status(201).json(doc)
      } catch (e) {
        if (clientId && e?.code === 11000) {
          // Lost a race with the same retry: return the winner.
          const existing = await Model.findOne({ userId, clientId })
          if (existing) return res.status(200).json(existing)
        }
        throw e
      }
    } catch (e) {
      next(e)
    }
  }

  const getAll = async (req, res, next) => {
    try {
      const userId = toObjectId(req.user?.id)
      if (!userId) return sendError(res, 401, MESSAGES.signIn)
      await catchUp(userId)
      const query = req.valid.query
      const { page, limit } = query
      const skip = (page - 1) * limit
      const range = parseRange(query)
      if (!range) return sendError(res, 400, 'Choose a valid date range')
      const filter = { userId: { $eq: userId } }
      if (Object.keys(range).length) filter.date = range
      if (query.groupId) filter.groupId = { $eq: toObjectId(query.groupId) }
      // q is escaped, so it can only ever match literally (no regex injection).
      const nameFilters = []
      if (query.q) {
        const text = { $regex: escapeRegex(query.q), $options: 'i' }
        nameFilters.push({ $or: [{ [field]: text }, { note: text }] })
      }
      if (query.category)
        nameFilters.push({ [field]: exactName(query.category) })
      if (nameFilters.length) filter.$and = nameFilters
      if (query.min !== undefined || query.max !== undefined) {
        filter.amountCents = {}
        if (query.min !== undefined) filter.amountCents.$gte = query.min
        if (query.max !== undefined) filter.amountCents.$lte = query.max
        if (
          filter.amountCents.$gte !== undefined &&
          filter.amountCents.$lte !== undefined &&
          filter.amountCents.$gte > filter.amountCents.$lte
        ) {
          return sendError(
            res,
            400,
            "The minimum amount can't be higher than the maximum"
          )
        }
      }
      const [data, [totals]] = await Promise.all([
        Model.find(filter)
          .sort(SORTS[query.sort])
          .skip(skip)
          .limit(limit)
          .lean(),
        // Count and sum of everything matching the filters (not just this page),
        // in one pass over the index instead of two.
        Model.aggregate([
          { $match: filter },
          {
            $group: {
              _id: null,
              count: { $sum: 1 },
              cents: { $sum: '$amountCents' },
            },
          },
        ]),
      ])
      const total = totals?.count ?? 0
      res.json({
        data: data.map(serializeTransaction),
        pagination: {
          total,
          page,
          limit,
          pages: Math.max(Math.ceil(total / limit), 1),
        },
        summary: { totalAmount: fromCents(totals?.cents) },
      })
    } catch (e) {
      next(e)
    }
  }

  const remove = async (req, res, next) => {
    const userId = toObjectId(req.user?.id)
    const _id = toObjectId(req.params?.id)
    if (!userId || !_id) {
      return sendError(
        res,
        404,
        `We couldn't find that ${entity.toLowerCase()}`
      )
    }
    try {
      const deleted = await Model.findOneAndDelete({
        _id: { $eq: _id },
        userId: { $eq: userId },
      }).lean()
      if (!deleted)
        return sendError(
          res,
          404,
          `We couldn't find that ${entity.toLowerCase()}`
        )
      sendMessage(res, `${entity} deleted successfully`)
    } catch (e) {
      next(e)
    }
  }

  const update = async (req, res, next) => {
    const userId = toObjectId(req.user?.id)
    const _id = toObjectId(req.params?.id)
    if (!userId || !_id) {
      return sendError(
        res,
        404,
        `We couldn't find that ${entity.toLowerCase()}`
      )
    }
    try {
      // clientId identifies a create; an edit must never rewrite it.
      const { groupId, ...changes } = await withCanonicalName(
        userId,
        req.valid.body
      )
      delete changes.clientId
      if (groupId && !(await ownsGroup(userId, groupId)))
        return sendError(res, 400, GROUP_GONE)
      // groupId: a string tags the row, null removes the tag, absent leaves it alone.
      const doc = await Model.findOneAndUpdate(
        { _id: { $eq: _id }, userId: { $eq: userId } },
        {
          $set: { ...changes, ...(groupId && { groupId }) },
          ...(groupId === null && { $unset: { groupId: '' } }),
        },
        { returnDocument: 'after' }
      ).lean()
      if (!doc)
        return sendError(
          res,
          404,
          `We couldn't find that ${entity.toLowerCase()}`
        )
      res.json(serializeTransaction(doc))
    } catch (e) {
      next(e)
    }
  }

  // Optional ?from=YYYY-MM-DD&to=YYYY-MM-DD (both inclusive).
  const parseRange = (query) => {
    const range = {}
    const fromRaw = sanitize(query.from)
    const toRaw = sanitize(query.to)
    if (fromRaw !== undefined) {
      const from = parseTransactionDate(fromRaw)
      if (!from) return null
      range.$gte = from
    }
    if (toRaw !== undefined) {
      const to = parseTransactionDate(toRaw)
      if (!to) return null
      if (typeof toRaw === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(toRaw)) {
        to.setUTCHours(23, 59, 59, 999)
      }
      range.$lte = to
    }
    if (range.$gte && range.$lte && range.$gte > range.$lte) return null
    return range
  }

  const downloadExcel = async (req, res, next) => {
    try {
      const userId = toObjectId(req.user?.id)
      if (!userId) return sendError(res, 401, MESSAGES.signIn)
      const range = parseRange(req.valid.query)
      if (!range) {
        return sendError(res, 400, 'Choose a valid date range')
      }
      // Build filter from sanitized literals only; do not sanitize() the filter
      // itself (that would strip intentional $gte/$lte date bounds).
      const filter = { userId: { $eq: userId } }
      if (Object.keys(range).length) filter.date = range
      if (req.valid.query.category) {
        filter[field] = exactName(req.valid.query.category)
      }

      const items = await Model.find(filter)
        .sort({ date: -1 })
        .limit(MAX_EXPORT_ROWS)
        .select(`${field} amountCents date note -_id`)
        .lean()
      const rows = items.map((i) => ({
        [label]: safeCell(i[field]),
        'Amount (INR)': fromCents(i.amountCents),
        Date: i.date,
        Note: safeCell(i.note ?? ''),
      }))
      const ws = xlsx.utils.json_to_sheet(rows)
      // Apply INR number format to the amount column (header row excluded).
      for (let r = 1; r <= rows.length; r++) {
        const cell = ws[xlsx.utils.encode_cell({ r, c: 1 })]
        if (cell) cell.z = INR_EXCEL_FORMAT
      }
      ws['!cols'] = [{ wch: 24 }, { wch: 18 }, { wch: 22 }, { wch: 40 }]
      const wb = xlsx.utils.book_new()
      xlsx.utils.book_append_sheet(wb, ws, entity)
      const buffer = xlsx.write(wb, { bookType: 'xlsx', type: 'buffer' })
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${entity.toLowerCase()}_details.xlsx"`
      )
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      )
      res.send(buffer)
    } catch (e) {
      next(e)
    }
  }

  // Daily totals for the overview chart (covers all data in the window, not one page).
  // Days are bucketed in the caller's zone (default IST, the app is INR-first).
  const overview = async (req, res, next) => {
    try {
      const userId = toObjectId(req.user?.id)
      if (!userId) return sendError(res, 401, MESSAGES.signIn)
      await catchUp(userId)
      const { days, tz, from, to } = req.valid.query
      const date = from
        ? {
            $gte: new Date(from),
            $lte: new Date(`${to}T23:59:59.999Z`),
          }
        : { $gte: new Date(Date.now() - days * 24 * 60 * 60 * 1000) }
      const rows = await Model.aggregate([
        {
          $match: {
            userId: { $eq: userId },
            date,
          },
        },
        {
          $group: {
            _id: {
              $dateToString: {
                format: '%Y-%m-%d',
                date: '$date',
                timezone: tz,
              },
            },
            amountCents: { $sum: '$amountCents' },
          },
        },
        { $sort: { _id: 1 } },
      ])
      res.json(
        rows.map((r) => ({ date: r._id, amount: fromCents(r.amountCents) }))
      )
    } catch (e) {
      next(e)
    }
  }

  return { add, getAll, remove, update, downloadExcel, overview }
}
