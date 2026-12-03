const crypto = require('node:crypto')
const { z } = require('zod')
const { sendError, sendMessage, MESSAGES } = require('../../utils/http')
const { toObjectId } = require('../../utils/objectId')
const { fromCents } = require('../../utils/money')
const Category = require('../category/category.model')
const { TYPES, keyOf, canonicalName } = require('../category/category.service')
const { parseTransactions, MAX_ROWS } = require('./import.parser')
const ImportMapping = require('./import.mapping.model')

const MAX_MAPPINGS = 500
const DAY_MS = 864e5
const ymd = (d) => d.toISOString().slice(0, 10)
const isZip = (b) => b.length > 3 && b[0] === 0x50 && b[1] === 0x4b
const looksBinary = (b) => b.subarray(0, 2048).includes(0)

// What the user changed in the preview, keyed by the row's line in the file.
const editsSchema = z
  .record(
    z.string().regex(/^\d+$/),
    z
      .object({
        name: z.string().trim().min(1).max(100).optional(),
        type: z.enum(['income', 'expense']).optional(),
        skip: z.boolean().optional(),
      })
      .strict()
  )
  .refine((o) => Object.keys(o).length <= MAX_ROWS)

// Columns the user picked when headers weren't recognised: field -> column index.
const MAPPING_FIELDS = [
  'date',
  'amount',
  'debit',
  'credit',
  'type',
  'name',
  'note',
]
const mappingSchema = z
  .object(
    Object.fromEntries(
      MAPPING_FIELDS.map((f) => [
        f,
        z.number().int().min(0).max(200).optional(),
      ])
    )
  )
  .strict()

// Spelling each name should get: an existing category's own, else the tidied one.
// Committing also creates the new categories; previewing only looks.
const alignNames = async (userId, rows, create) => {
  const aligned = new Map()
  const existing = new Map(
    (await Category.find({ userId }).select('type name nameKey').lean()).map(
      (c) => [`${c.type}|${c.nameKey}`, c.name]
    )
  )
  for (const { type, name } of rows) {
    const key = `${type}|${keyOf(name)}`
    if (aligned.has(key)) continue
    if (existing.has(key)) {
      aligned.set(key, { name: existing.get(key), fresh: false })
    } else {
      const final = create ? await canonicalName(userId, type, name) : name
      aligned.set(key, { name: final, fresh: true })
    }
  }
  return aligned
}

// Rows already in the account (same name, amount and day) are skipped, so importing
// the same file twice is harmless. Two identical rows inside one file both count.
const markDuplicates = async (userId, rows) => {
  const keyFor = (name, cents, date) => `${keyOf(name)}|${cents}|${ymd(date)}`
  for (const type of Object.keys(TYPES)) {
    const mine = rows.filter((r) => r.type === type)
    if (!mine.length) continue
    const { Model, field } = TYPES[type]
    const times = mine.map((r) => r.date.getTime())
    const have = await Model.find({
      userId,
      // A day either side, to spot near-matches too.
      date: {
        $gte: new Date(Math.min(...times) - DAY_MS),
        $lt: new Date(Math.max(...times) + 2 * DAY_MS),
      },
    })
      .select(`${field} amountCents date -_id`)
      .lean()
      .then((list) =>
        list.map((h) => ({
          key: keyFor(h[field], h.amountCents, h.date),
          cents: h.amountCents,
          time: h.date.getTime(),
          used: false,
        }))
      )
    // Exact repeats (same name, amount and day) are skipped outright.
    for (const r of mine) {
      const k = keyFor(r.name, r.amountCents, r.date)
      const hit = have.find((h) => !h.used && h.key === k)
      if (hit) {
        hit.used = true
        r.duplicate = true
      }
    }
    // Same amount within a day under another name: probably the same payment, so the
    // preview leaves it unticked for the user to decide.
    for (const r of mine) {
      if (r.duplicate) continue
      const hit = have.find(
        (h) =>
          !h.used &&
          h.cents === r.amountCents &&
          Math.abs(h.time - r.date.getTime()) <= DAY_MS
      )
      if (hit) {
        hit.used = true
        r.maybe = true
      }
    }
  }
}

const totals = (rows, type) => {
  const mine = rows.filter((r) => r.type === type)
  return {
    count: mine.length,
    total: fromCents(mine.reduce((t, r) => t + r.amountCents, 0)),
  }
}

// Applies what earlier imports taught us ("Acme Labs" -> "Salary").
const applyMappings = async (userId, rows) => {
  const maps = await ImportMapping.find({ userId }).lean()
  const learned = new Map(maps.map((m) => [`${m.type}|${m.fromKey}`, m.to]))
  for (const r of rows) {
    r.auto = r.name
    const to = learned.get(`${r.type}|${keyOf(r.name)}`)
    if (to) r.name = to
  }
}

// Applies the user's preview edits (category, type, left out).
const applyEdits = (rows, edits) => {
  const kept = []
  for (const r of rows) {
    const e = edits[String(r.line)]
    if (e?.skip) continue
    if (e?.type) r.type = e.type
    if (e?.name) {
      r.edited = keyOf(e.name) !== keyOf(r.name)
      r.name = e.name
    }
    kept.push(r)
  }
  return kept
}

// Remembers category edits so the next import already files these rows correctly.
const learn = async (userId, rows) => {
  const taught = rows.filter((r) => r.edited && r.auto !== 'Uncategorized')
  if (!taught.length) return
  if ((await ImportMapping.countDocuments({ userId })) >= MAX_MAPPINGS) return
  await ImportMapping.bulkWrite(
    taught.map((r) => ({
      updateOne: {
        filter: { userId, type: r.type, fromKey: keyOf(r.auto) },
        update: { $set: { to: r.name } },
        upsert: true,
      },
    })),
    { ordered: false }
  )
}

// POST /import?mode=preview|commit&type=expense|income  (multipart `file`, `edits`)
// Stateless: the client sends the same file for the preview and the commit.
exports.importTransactions = async (req, res, next) => {
  try {
    const userId = toObjectId(req.user?.id)
    if (!userId) return sendError(res, 401, MESSAGES.signIn)
    const buffer = req.file?.buffer
    if (!buffer?.length) return sendError(res, 400, 'Choose a file to import')
    const isXlsx = /\.xlsx$/i.test(req.file.originalname)
    if (isXlsx ? !isZip(buffer) : looksBinary(buffer)) {
      return sendError(res, 400, "That file isn't a valid CSV or XLSX")
    }

    let edits = {}
    if (req.body?.edits) {
      try {
        edits = editsSchema.parse(JSON.parse(req.body.edits))
      } catch {
        return sendError(res, 400, "Your changes couldn't be read. Try again")
      }
    }

    let mapping
    if (req.body?.mapping) {
      try {
        mapping = mappingSchema.parse(JSON.parse(req.body.mapping))
      } catch {
        return sendError(res, 400, "Those columns couldn't be read. Try again")
      }
    }

    const { mode, type } = req.valid.query
    const parsed = parseTransactions(buffer, { defaultType: type, mapping })
    if (parsed.needsMapping) {
      return res.status(400).json({
        message: parsed.error,
        code: 'NEEDS_MAPPING',
        needsMapping: parsed.needsMapping,
      })
    }
    if (parsed.error) return sendError(res, 400, parsed.error)
    const { skipped, columns, split, dateOrder, signed, ambiguousDates } =
      parsed
    if (!parsed.rows.length) {
      return sendError(
        res,
        400,
        'None of the rows could be read. Check the date and amount columns'
      )
    }

    const commit = mode === 'commit'
    await applyMappings(userId, parsed.rows)
    const rows = applyEdits(parsed.rows, edits)
    const aligned = await alignNames(userId, rows, commit)
    for (const r of rows) {
      r.name = aligned.get(`${r.type}|${keyOf(r.name)}`).name
    }
    await markDuplicates(userId, rows)
    const fresh = rows.filter((r) => !r.duplicate)

    let batchId = null
    if (commit && fresh.length) {
      batchId = crypto.randomUUID()
      for (const t of Object.keys(TYPES)) {
        const { Model, field } = TYPES[t]
        const docs = fresh
          .filter((r) => r.type === t)
          .map((r) => ({
            userId,
            [field]: r.name,
            amountCents: r.amountCents,
            date: r.date,
            importBatch: batchId,
            ...(r.note && { note: r.note }),
          }))
        if (docs.length) await Model.insertMany(docs, { ordered: false })
      }
      await learn(userId, fresh)
    }

    const times = fresh.map((r) => r.date.getTime())
    const newCategories = [
      ...new Set(
        [...aligned.values()].filter((a) => a.fresh).map((a) => a.name)
      ),
    ]
    res.status(commit ? 201 : 200).json({
      committed: commit,
      batchId,
      imported: commit ? fresh.length : 0,
      toImport: fresh.length,
      duplicates: rows.length - fresh.length,
      skippedCount: skipped.length,
      skipped,
      income: totals(fresh, 'income'),
      expense: totals(fresh, 'expense'),
      range: times.length
        ? {
            from: ymd(new Date(Math.min(...times))),
            to: ymd(new Date(Math.max(...times))),
          }
        : null,
      newCategories: newCategories.slice(0, 30),
      columns,
      split,
      defaultType: type,
      assumed: fresh.filter((r) => r.guessed).length,
      signed,
      dateOrder: ambiguousDates ? dateOrder : null,
      // Everything that would be added, so the preview can be reviewed and edited.
      rows: commit
        ? undefined
        : fresh.map((r) => ({
            line: r.line,
            type: r.type,
            name: r.name,
            amount: fromCents(r.amountCents),
            date: ymd(r.date),
            note: r.note,
            maybe: Boolean(r.maybe),
          })),
    })
  } catch (e) {
    next(e)
  }
}

// DELETE /import/:batchId  removes everything one import added.
exports.undoImport = async (req, res, next) => {
  try {
    const userId = toObjectId(req.user?.id)
    if (!userId) return sendError(res, 401, MESSAGES.signIn)
    const { batchId } = req.valid.params
    const results = await Promise.all(
      Object.values(TYPES).map(({ Model }) =>
        Model.deleteMany({
          userId: { $eq: userId },
          importBatch: { $eq: batchId },
        })
      )
    )
    const removed = results.reduce((t, r) => t + r.deletedCount, 0)
    if (!removed) return sendError(res, 404, 'That import was already undone')
    sendMessage(
      res,
      `Removed ${removed} imported transaction${removed === 1 ? '' : 's'}`
    )
  } catch (e) {
    next(e)
  }
}
