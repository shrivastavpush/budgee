const { z } = require('zod')
const { amountSchema } = require('../../utils/amountSchema')
const {
  FREQUENCIES,
  DAY,
  nextOccurrence,
  toUtcDay,
} = require('../../utils/recurrence')

const NAME_MAX = 100
const NOTE_MAX = 200

const amount = amountSchema('Amount')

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
  .max(NAME_MAX, 'Name can be up to 100 characters')

const groupId = z
  .string()
  .regex(/^[0-9a-f]{24}$/i, 'Choose a valid trip or group')

const icon = z.string().max(200, 'Icon is too long')
const note = z
  .string()
  .trim()
  .max(NOTE_MAX, `Note must be ${NOTE_MAX} characters or fewer`)
  .optional()

// Without `backfill`, a rule starts today or later (a past start would silently add
// rows). One day of slack covers users whose "today" is ahead of UTC.
const notInPast = (d) => d.getTime() >= toUtcDay(new Date()).getTime() - DAY

// Past entries one rule may add in a single go.
const MAX_BACKFILL = 366

// The date the rule first produces a transaction. `alreadyRecorded` means the start
// date's own entry exists (a rule made from an existing transaction), so the rule
// begins at the next occurrence.
const firstRun = (v) => {
  const anchor = v.startDate.getUTCDate()
  let d = v.alreadyRecorded
    ? nextOccurrence(v.startDate, v.frequency, anchor)
    : v.startDate
  if (v.skipPast) {
    // Leave the past alone: begin at the first occurrence from today on.
    const today = toUtcDay(new Date())
    for (let i = 0; d < today && i < 5000; i++) {
      d = nextOccurrence(d, v.frequency, anchor)
    }
  }
  return d
}

const backfillCount = (v) => {
  const today = toUtcDay(new Date())
  const end = v.endDate && v.endDate < today ? v.endDate : today
  let count = 0
  for (
    let d = firstRun(v);
    d <= end && count <= MAX_BACKFILL;
    d = nextOccurrence(d, v.frequency, v.startDate.getUTCDate())
  ) {
    count++
  }
  return count
}

const createBody = z
  .object({
    name,
    amount,
    note,
    startDate: day('Choose a valid start date'),
    type: z.enum(['income', 'expense'], {
      error: 'Choose income or expense',
    }),
    frequency: z.enum(FREQUENCIES, {
      error: 'Choose how often it repeats',
    }),
    endDate: day('Choose a valid end date').nullish(),
    icon: icon.optional(),
    groupId: groupId.optional(),
    // Add the entries between a past start date and today.
    backfill: z.boolean().optional(),
    // Skip past occurrences instead of adding them.
    skipPast: z.boolean().optional(),
    // The start date's entry already exists: begin at the next occurrence.
    alreadyRecorded: z.boolean().optional(),
  })
  .refine((v) => !v.endDate || v.endDate >= v.startDate, {
    message: "End date can't be before the start date",
    path: ['endDate'],
  })
  .refine((v) => v.backfill || notInPast(firstRun(v)), {
    message: "Start date can't be in the past",
    path: ['startDate'],
  })
  .refine((v) => !v.backfill || backfillCount(v) <= MAX_BACKFILL, {
    message: `That would add more than ${MAX_BACKFILL} past entries. Choose a later start date`,
    path: ['startDate'],
  })
  .transform((v) => ({
    name: v.name,
    amountCents: v.amount,
    ...(v.note !== undefined && { note: v.note }),
    nextRunAt: firstRun(v),
    type: v.type,
    icon: v.icon ?? '',
    frequency: v.frequency,
    anchorDay: v.startDate.getUTCDate(),
    endDate: v.endDate ?? null,
    ...(v.groupId && { groupId: v.groupId }),
  }))

// PATCH: any subset. Only fields that are present are changed.
const updateBody = z
  .object({
    name: name.optional(),
    amount: amount.optional(),
    note,
    frequency: z.enum(FREQUENCIES).optional(),
    endDate: day('Choose a valid end date').nullable().optional(),
    active: z.boolean({ error: 'active must be true or false' }).optional(),
    icon: icon.optional(),
    // A string tags the rule with a trip/group, null removes the tag.
    groupId: groupId.nullable().optional(),
  })
  .refine((v) => Object.keys(v).length > 0, {
    message: 'Change at least one thing to save',
  })
  .transform(({ amount: cents, ...rest }) => ({
    ...rest,
    ...(cents !== undefined && { amountCents: cents }),
  }))

module.exports = { createBody, updateBody }
