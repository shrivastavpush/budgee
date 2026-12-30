const { z } = require('zod')
const { amountSchema } = require('../../utils/amountSchema')
const { safeTimeZone } = require('../../utils/timezone')
const { daysBetween } = require('./allowance.logic')

const MAX_PERIOD_DAYS = 366

const day = z
  .string({ error: 'Choose a date' })
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Choose a valid date')
  .refine((d) => !Number.isNaN(Date.parse(d)), 'Choose a valid date')

const tz = z
  .string()
  .optional()
  .transform((v) => safeTimeZone(v))

const getQuery = z.object({ tz })

const putBody = z
  .object({ amount: amountSchema('Budget'), startDate: day, endDate: day })
  .refine((b) => b.endDate >= b.startDate, {
    message: 'The end date must be on or after the start date',
    path: ['endDate'],
  })
  .refine((b) => daysBetween(b.startDate, b.endDate) + 1 <= MAX_PERIOD_DAYS, {
    message: `A period can be up to ${MAX_PERIOD_DAYS} days`,
    path: ['endDate'],
  })
  .transform(({ amount, startDate, endDate }) => ({
    amountCents: amount,
    startDate,
    endDate,
  }))

module.exports = { getQuery, putBody }
