const { z } = require('zod')
const { toCents } = require('../../utils/money')
const { safeTimeZone } = require('../../utils/timezone')

const upsertBody = z
  .object({
    category: z
      .string({ error: 'Category is required' })
      .trim()
      .min(1, 'Category is required')
      .max(100, 'Category is too long'),
    limit: z
      .union([z.number(), z.string()], {
        error: 'Limit must be a number greater than 0',
      })
      .transform((v) => toCents(v))
      .refine((c) => c !== null, 'Limit must be a number greater than 0'),
  })
  .transform(({ category, limit }) => ({
    category,
    categoryKey: category.toLowerCase(),
    limitCents: limit,
  }))

const listQuery = z.object({
  tz: z
    .string()
    .optional()
    .transform((v) => safeTimeZone(v)),
})

module.exports = { upsertBody, listQuery }
