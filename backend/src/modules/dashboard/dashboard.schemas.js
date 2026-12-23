const { z } = require('zod')
const { safeTimeZone } = require('../../utils/timezone')

const dashboardQuery = z.object({
  tz: z
    .string()
    .optional()
    .transform((v) => safeTimeZone(v)),
})

module.exports = { dashboardQuery }
