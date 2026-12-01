const xlsx = require('xlsx')
const { catchUp } = require('../recurring/recurring.catchup')
const mongoose = require('mongoose')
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

// Prevent spreadsheet formula injection in exported cells.
const safeCell = (v) =>
  typeof v === 'string' && /^[=+\-@\t\r]/.test(v) ? `'${v}` : v

/** Sanitize + typeof-check + ObjectId so query values are never operator objects. */
const asObjectId = (raw) => {
  const id = sanitize(raw)
  if (typeof id !== 'string' || !mongoose.isValidObjectId(id)) return null
  return new mongoose.Types.ObjectId(id)
}

/**
 * Builds CRUD + export handlers for a transaction model.
 * field: label field ('source' | 'category'); label/entity: display names.
 */
module.exports = ({ Model, field, label, entity }) => {
  const add = async (req, res, next) => {
    try {
      const userId = asObjectId(sanitize(req.user?.id))
      if (!userId) return res.status(401).json({ message: 'Unauthorized' })
      // req.valid.body is parsed by the route's schema (see transaction.schemas.js).
      const { clientId } = req.valid.body
      // A retried offline write carries the same clientId: answer with the row
      // that already exists instead of adding a duplicate.
      if (clientId) {
        const existing = await Model.findOne({ userId, clientId })
        if (existing) return res.status(200).json(existing)
      }
      try {
        const doc = await Model.create({ userId, ...req.valid.body })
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
      const userId = asObjectId(sanitize(req.user?.id))
      if (!userId) return res.status(401).json({ message: 'Unauthorized' })
      await catchUp(userId)
      const query = req.valid.query
      const { page, limit } = query
      const skip = (page - 1) * limit
      const range = parseRange(query)
      if (!range) return res.status(400).json({ message: 'Invalid date range' })
      const filter = { userId: { $eq: userId } }
      if (Object.keys(range).length) filter.date = range
      // q is escaped, so it can only ever match literally (no regex injection).
      if (query.q) {
        filter[field] = { $regex: escapeRegex(query.q), $options: 'i' }
      }
      if (query.min !== undefined || query.max !== undefined) {
        filter.amountCents = {}
        if (query.min !== undefined) filter.amountCents.$gte = query.min
        if (query.max !== undefined) filter.amountCents.$lte = query.max
        if (
          filter.amountCents.$gte !== undefined &&
          filter.amountCents.$lte !== undefined &&
          filter.amountCents.$gte > filter.amountCents.$lte
        ) {
          return res.status(400).json({ message: 'Invalid amount range' })
        }
      }
      const [data, total, sums] = await Promise.all([
        Model.find(filter)
          .sort(SORTS[query.sort])
          .skip(skip)
          .limit(limit)
          .lean(),
        Model.countDocuments(filter),
        // Total of everything matching the filters (not just this page).
        Model.aggregate([
          { $match: filter },
          { $group: { _id: null, cents: { $sum: '$amountCents' } } },
        ]),
      ])
      res.json({
        data: data.map(serializeTransaction),
        pagination: {
          total,
          page,
          limit,
          pages: Math.max(Math.ceil(total / limit), 1),
        },
        summary: { totalAmount: fromCents(sums[0]?.cents) },
      })
    } catch (e) {
      next(e)
    }
  }

  const remove = async (req, res, next) => {
    const userId = asObjectId(sanitize(req.user?.id))
    const _id = asObjectId(sanitize(req.params?.id))
    if (!userId || !_id) {
      return res.status(404).json({ message: `${entity} not found` })
    }
    try {
      const deleted = await Model.findOneAndDelete({
        _id: { $eq: _id },
        userId: { $eq: userId },
      }).lean()
      if (!deleted)
        return res.status(404).json({ message: `${entity} not found` })
      res.json({ message: `${entity} deleted successfully` })
    } catch (e) {
      next(e)
    }
  }

  const update = async (req, res, next) => {
    const userId = asObjectId(sanitize(req.user?.id))
    const _id = asObjectId(sanitize(req.params?.id))
    if (!userId || !_id) {
      return res.status(404).json({ message: `${entity} not found` })
    }
    try {
      // clientId identifies a create; an edit must never rewrite it.
      const changes = { ...req.valid.body }
      delete changes.clientId
      const doc = await Model.findOneAndUpdate(
        { _id: { $eq: _id }, userId: { $eq: userId } },
        changes,
        { returnDocument: 'after' }
      ).lean()
      if (!doc) return res.status(404).json({ message: `${entity} not found` })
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
      const userId = asObjectId(sanitize(req.user?.id))
      if (!userId) return res.status(401).json({ message: 'Unauthorized' })
      const range = parseRange(req.valid.query)
      if (!range) {
        return res.status(400).json({ message: 'Invalid date range' })
      }
      // Build filter from sanitized literals only; do not sanitize() the filter
      // itself (that would strip intentional $gte/$lte date bounds).
      const filter = { userId: { $eq: userId } }
      if (Object.keys(range).length) filter.date = range

      const items = await Model.find(filter)
        .sort({ date: -1 })
        .limit(MAX_EXPORT_ROWS)
        .select(`${field} amountCents date -_id`)
        .lean()
      const rows = items.map((i) => ({
        [label]: safeCell(i[field]),
        'Amount (INR)': fromCents(i.amountCents),
        Date: i.date,
      }))
      const ws = xlsx.utils.json_to_sheet(rows)
      // Apply INR number format to the amount column (header row excluded).
      for (let r = 1; r <= rows.length; r++) {
        const cell = ws[xlsx.utils.encode_cell({ r, c: 1 })]
        if (cell) cell.z = INR_EXCEL_FORMAT
      }
      ws['!cols'] = [{ wch: 24 }, { wch: 18 }, { wch: 22 }]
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
      const userId = asObjectId(sanitize(req.user?.id))
      if (!userId) return res.status(401).json({ message: 'Unauthorized' })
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
