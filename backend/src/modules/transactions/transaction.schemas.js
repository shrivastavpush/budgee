const { z } = require('zod')
const { MAX_AMOUNT, MAX_AMOUNT_LABEL, toCents } = require('../../utils/money')
const { amountSchema } = require('../../utils/amountSchema')
const { safeTimeZone } = require('../../utils/timezone')

const MAX_LABEL_LENGTH = 100
const MAX_ICON_LENGTH = 200
const MAX_NOTE_LENGTH = 200
const MAX_CLIENT_ID_LENGTH = 64
const DEFAULT_LIMIT = 20
const MAX_LIMIT = 100

const amount = amountSchema('Amount')

const objectId = z.string().regex(/^[0-9a-f]{24}$/i, 'Invalid id')

const date = z
  .union([z.string(), z.number()], { error: 'Choose a valid date' })
  .transform((v) => new Date(v))
  .refine((d) => !Number.isNaN(d.getTime()), 'Choose a valid date')

/** Body for create/update. Output is shaped for the model (amountCents, Date). */
const transactionBody = ({ field, label }) =>
  z
    .object({
      [field]: z
        .string({ error: `${label} is required` })
        .trim()
        .min(1, `${label} is required`)
        .max(
          MAX_LABEL_LENGTH,
          `${label} can be up to ${MAX_LABEL_LENGTH} characters`
        ),
      amount,
      // An empty note clears it; an absent one leaves a saved note alone.
      note: z
        .string()
        .trim()
        .max(
          MAX_NOTE_LENGTH,
          `Note must be ${MAX_NOTE_LENGTH} characters or fewer`
        )
        .optional(),
      date,
      icon: z.string().max(MAX_ICON_LENGTH, 'Icon is too long').optional(),
      clientId: z
        .string()
        .trim()
        .min(1)
        .max(MAX_CLIENT_ID_LENGTH, 'Client id is too long')
        .optional(),
      // Trip/group to tag this with; null removes the tag when editing.
      groupId: objectId.nullable().optional(),
    })
    // `icon` and `note` are only included when sent: editing a row from a client
    // that doesn't send them must not wipe what was saved earlier.
    .transform(
      ({
        icon,
        note,
        clientId,
        groupId,
        amount: amountCents,
        date: when,
        ...rest
      }) => ({
        ...rest,
        ...(groupId !== undefined && { groupId }),
        amountCents,
        ...(note !== undefined && { note }),
        date: when,
        ...(icon !== undefined && { icon }),
        ...(clientId !== undefined && { clientId }),
      })
    )

// Optional inclusive range, YYYY-MM-DD or any parseable date.
const rangeBound = z
  .string()
  .refine(
    (v) => !Number.isNaN(new Date(v).getTime()),
    'Choose a valid date range'
  )
  .optional()

const money = (label) =>
  z.coerce
    .number({ error: `Enter the ${label.toLowerCase()} as a number` })
    .min(0, `${label} can't be negative`)
    .max(MAX_AMOUNT, `${label} can't be more than ${MAX_AMOUNT_LABEL}`)
    .transform((n) => toCents(n) ?? 0)
    .optional()

const SORT_KEYS = ['newest', 'oldest', 'highest', 'lowest']

const listQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .default(DEFAULT_LIMIT)
    .transform((n) => Math.min(n, MAX_LIMIT)),
  from: rangeBound,
  to: rangeBound,
  // Only transactions tagged with this trip/group.
  groupId: objectId.optional(),
  // Exactly this name (source/category), case-insensitive.
  category: z
    .string()
    .trim()
    .max(100, 'Category can be up to 100 characters')
    .optional(),
  // Search the name (source/category) and the note, literal and case-insensitive.
  q: z
    .string()
    .trim()
    .max(100, 'Search can be up to 100 characters')
    .optional(),
  min: money('Minimum amount'),
  max: money('Maximum amount'),
  sort: z
    .enum(SORT_KEYS, { error: 'Choose a valid sort order' })
    .default('newest'),
})

const exportQuery = z.object({
  from: rangeBound,
  to: rangeBound,
  groupId: objectId.optional(),
  category: z
    .string()
    .trim()
    .max(100, 'Category can be up to 100 characters')
    .optional(),
})

// Overview buckets days in the caller's zone; IST stays the default (INR-only app).
const ymd = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Choose a valid date range')
  .refine(
    (v) => !Number.isNaN(new Date(v).getTime()),
    'Choose a valid date range'
  )

const overviewQuery = z
  .object({
    // An explicit from/to (YYYY-MM-DD, inclusive) replaces the rolling `days` window.
    from: ymd.optional(),
    to: ymd.optional(),
    days: z.coerce
      .number()
      .int()
      .default(30)
      .transform((n) => Math.min(Math.max(n, 1), 365)),
    tz: z
      .string()
      .optional()
      .transform((v) => (v === undefined ? 'Asia/Kolkata' : safeTimeZone(v))),
  })
  .refine((q) => (q.from === undefined) === (q.to === undefined), {
    message: 'Choose both a start and an end date',
  })
  .refine((q) => !q.from || q.from <= q.to, {
    message: 'Choose a valid date range',
  })

module.exports = { transactionBody, listQuery, exportQuery, overviewQuery }
