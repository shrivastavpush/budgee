const { z } = require('zod')
const { toCents } = require('./money')

// Zod field for a money amount: accepts a number or numeric string, outputs integer
// cents, and fails with "<label> must be a number greater than 0".
const amountSchema = (label = 'Amount') => {
  const message = `${label} must be a number greater than 0`
  return z
    .union([z.number(), z.string()], { error: message })
    .transform((v) => toCents(v))
    .refine((cents) => cents !== null, message)
}

module.exports = { amountSchema }
