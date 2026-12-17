const { z } = require('zod')
const { amountSchema } = require('../../utils/amountSchema')

const name = z
  .string({ error: 'Name is required' })
  .trim()
  .min(1, 'Name is required')
  .max(100, 'Name can be up to 100 characters')

// 'YYYY-MM-DD' (or null to clear) -> Date at UTC midnight.
const deadline = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Choose a valid date')
  .transform((v, ctx) => {
    const d = new Date(`${v}T00:00:00.000Z`)
    // JS rolls 2027-02-31 over to March: reject dates that aren't real.
    if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== v) {
      ctx.issues.push({
        code: 'custom',
        message: 'Choose a valid date',
        input: v,
      })
      return z.NEVER
    }
    return d
  })
  .nullable()
  .optional()

const createBody = z
  .object({ name, target: amountSchema('Target'), deadline })
  .transform(({ name, target, deadline }) => ({
    name,
    targetCents: target,
    ...(deadline !== undefined && { deadline }),
  }))

const updateBody = z
  .object({
    name: name.optional(),
    target: amountSchema('Target').optional(),
    deadline,
  })
  .transform(({ name, target, deadline }) => ({
    ...(name !== undefined && { name }),
    ...(target !== undefined && { targetCents: target }),
    ...(deadline !== undefined && { deadline }),
  }))
  .refine((v) => Object.keys(v).length > 0, 'Nothing to change')

// Set money aside ('add', the default) or take some back ('withdraw').
const moveBody = z
  .object({
    amount: amountSchema('Amount'),
    action: z.enum(['add', 'withdraw']).default('add'),
  })
  .transform(({ amount, action }) => ({ amountCents: amount, action }))

module.exports = { createBody, updateBody, moveBody }
