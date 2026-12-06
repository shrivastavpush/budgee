const { z } = require('zod')
const { amountSchema } = require('../../utils/amountSchema')
const { safeTimeZone } = require('../../utils/timezone')

const upsertBody = z
  .object({
    category: z
      .string({ error: 'Category is required' })
      .trim()
      .min(1, 'Category is required')
      .max(100, 'Category can be up to 100 characters'),
    limit: amountSchema('Limit'),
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
