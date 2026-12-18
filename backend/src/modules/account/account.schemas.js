const { z } = require('zod')
const { amountSchema } = require('../../utils/amountSchema')
const { KINDS } = require('./account.logic')

const name = z
  .string({ error: 'Name is required' })
  .trim()
  .min(1, 'Name is required')
  .max(100, 'Name can be up to 100 characters')

const kind = z.enum(KINDS, { error: 'Choose a type' })

// A balance may be exactly 0 (an empty wallet, a card paid off); anything else follows
// the usual amount rules.
const positive = amountSchema('Balance')
const balance = z.unknown().transform((v, ctx) => {
  const isZero =
    (typeof v === 'number' || (typeof v === 'string' && v.trim() !== '')) &&
    Number(v) === 0
  if (isZero) return 0
  const r = positive.safeParse(v)
  if (r.success) return r.data
  for (const issue of r.error.issues) ctx.issues.push({ ...issue, input: v })
  return z.NEVER
})

const createBody = z
  .object({ name, kind, balance })
  .transform(({ name, kind, balance }) => ({
    name,
    kind,
    balanceCents: balance,
  }))

const updateBody = z
  .object({
    name: name.optional(),
    kind: kind.optional(),
    balance: balance.optional(),
  })
  .transform(({ name, kind, balance }) => ({
    ...(name !== undefined && { name }),
    ...(kind !== undefined && { kind }),
    ...(balance !== undefined && { balanceCents: balance }),
  }))
  .refine((v) => Object.keys(v).length > 0, 'Nothing to change')

const historyQuery = z.object({
  days: z.coerce.number().int().min(7).max(365).default(90),
})

module.exports = { createBody, updateBody, historyQuery }
