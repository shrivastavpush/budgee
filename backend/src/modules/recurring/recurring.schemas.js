const { z } = require('zod')
const { toCents } = require('../../utils/money')
const { FREQUENCIES, DAY, toUtcDay } = require('../../utils/recurrence')

const NAME_MAX = 100

const amount = z
  .union([z.number(), z.string()], {
    error: 'Amount must be a number greater than 0',
  })
  .transform((v) => toCents(v))
  .refine((c) => c !== null, 'Amount must be a number greater than 0')

const day = (message) =>
  z
    .union([z.string(), z.number()], { error: message })
    .transform((v) => new Date(v))
    .refine((d) => !Number.isNaN(d.getTime()), message)
    .transform(toUtcDay)

const name = z
  .string({ error: 'Name is required' })
  .trim()
  .min(1, 'Name is required')
  .max(NAME_MAX, 'Name is too long')

const icon = z.string().max(200, 'Icon is too long')

// A rule starts today or later (a past start would silently backfill rows).
// One day of slack covers users whose "today" is ahead of UTC.
const notInPast = (d) => d.getTime() >= toUtcDay(new Date()).getTime() - DAY

const createBody = z
  .object({
    type: z.enum(['income', 'expense'], {
      error: 'Type must be income or expense',
    }),
    name,
    amount,
    frequency: z.enum(FREQUENCIES, {
      error: 'Frequency must be daily, weekly, monthly or yearly',
    }),
    startDate: day('A valid start date is required').refine(
      notInPast,
      "Start date can't be in the past"
    ),
    endDate: day('A valid end date is required').nullish(),
    icon: icon.optional(),
  })
  .refine((v) => !v.endDate || v.endDate >= v.startDate, {
    message: 'End date must be on or after the start date',
    path: ['endDate'],
  })
  .transform((v) => ({
    type: v.type,
    name: v.name,
    icon: v.icon ?? '',
    amountCents: v.amount,
    frequency: v.frequency,
    anchorDay: v.startDate.getUTCDate(),
    nextRunAt: v.startDate,
    endDate: v.endDate ?? null,
  }))

// PATCH: any subset. Only fields that are present are changed.
const updateBody = z
  .object({
    name: name.optional(),
    amount: amount.optional(),
    frequency: z.enum(FREQUENCIES).optional(),
    endDate: day('A valid end date is required').nullable().optional(),
    active: z.boolean({ error: 'active must be true or false' }).optional(),
    icon: icon.optional(),
  })
  .refine((v) => Object.keys(v).length > 0, {
    message: 'Nothing to update',
  })
  .transform(({ amount: cents, ...rest }) => ({
    ...rest,
    ...(cents !== undefined && { amountCents: cents }),
  }))

module.exports = { createBody, updateBody }
