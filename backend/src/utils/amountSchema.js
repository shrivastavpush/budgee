const { z } = require('zod')
const { MAX_AMOUNT, MAX_AMOUNT_LABEL, toCents } = require('./money')

// Zod field for a money amount: accepts a number or numeric string and outputs integer
// cents. Each way it can be wrong gets its own plain-language message, so the user
// knows what to change ("Amount can't be more than ₹100 crore"), not just that it
// failed.
const amountSchema = (label = 'Amount') => {
  const noun = label.toLowerCase()
  return z.unknown().transform((v, ctx) => {
    const fail = (message) => {
      ctx.issues.push({ code: 'custom', message, input: v })
      return z.NEVER
    }
    if (v === null || v === undefined || (typeof v === 'string' && !v.trim())) {
      return fail(`Enter the ${noun}`)
    }
    const value =
      typeof v === 'number' || typeof v === 'string' ? Number(v) : NaN
    if (!Number.isFinite(value)) {
      return fail(`Enter the ${noun} as a number, like 250 or 99.50`)
    }
    if (value <= 0) return fail(`${label} must be more than ₹0`)
    if (value > MAX_AMOUNT) {
      return fail(`${label} can't be more than ${MAX_AMOUNT_LABEL}`)
    }
    const cents = toCents(value)
    if (cents === null) return fail(`${label} must be at least ₹0.01`)
    return cents
  })
}

module.exports = { amountSchema }
