const { z } = require('zod')
const { safeTimeZone } = require('../../utils/timezone')
const { isPushEndpoint } = require('./push.logic')

const endpoint = z
  .string()
  .refine(isPushEndpoint, 'That is not a browser push address')
const b64url = (min, max) =>
  z
    .string()
    .min(min)
    .max(max)
    .regex(/^[A-Za-z0-9_-]+={0,2}$/, 'Invalid key')
const hour = z.number().int().min(0).max(23).nullable()

const subscribeBody = z
  .object({
    subscription: z.object({
      endpoint,
      keys: z.object({ p256dh: b64url(20, 200), auth: b64url(8, 100) }),
    }),
    tz: z.string().optional().transform(safeTimeZone),
    hour: hour.optional(),
    weekly: z.boolean().optional(),
    alerts: z.boolean().optional(),
  })
  .transform(({ subscription, tz, hour, weekly, alerts }) => ({
    endpoint: subscription.endpoint,
    p256dh: subscription.keys.p256dh,
    auth: subscription.keys.auth,
    tz,
    ...(hour !== undefined && { hour }),
    ...(weekly !== undefined && { weekly }),
    ...(alerts !== undefined && { alerts }),
  }))

const updateBody = z
  .object({
    endpoint,
    hour: hour.optional(),
    weekly: z.boolean().optional(),
    alerts: z.boolean().optional(),
  })
  .refine(
    (v) =>
      v.hour !== undefined || v.weekly !== undefined || v.alerts !== undefined,
    'Nothing to change'
  )

const endpointBody = z.object({ endpoint })
const endpointQuery = z.object({ endpoint })

module.exports = { subscribeBody, updateBody, endpointBody, endpointQuery }
