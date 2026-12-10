const { z } = require('zod')
const { safeTimeZone } = require('../../utils/timezone')

const dashboardQuery = z.object({
  tz: z
    .string()
    .optional()
    .transform((v) => safeTimeZone(v)),
})

const monthQuery = z.object({
  month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Choose a valid month'),
  tz: z
    .string()
    .optional()
    .transform((v) => safeTimeZone(v)),
})

module.exports = { dashboardQuery, monthQuery }
