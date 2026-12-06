// Largest single amount the API accepts (keep in step with backend utils/money.js).
export const MAX_AMOUNT = 1e9
export const MAX_AMOUNT_LABEL = '₹100 crore'

// What is wrong with a typed money amount, in plain words, or null when it is fine.
// Mirrors the server's messages so the user hears the same thing either way.
export const amountProblem = (value, noun = 'amount') => {
  const text = String(value ?? '').trim()
  const label = noun[0].toUpperCase() + noun.slice(1)
  if (!text) return `Enter the ${noun}`
  const n = Number(text)
  if (!Number.isFinite(n)) {
    return `Enter the ${noun} as a number, like 250 or 99.50`
  }
  if (n <= 0) return `${label} must be more than ₹0`
  if (n > MAX_AMOUNT) return `${label} can't be more than ${MAX_AMOUNT_LABEL}`
  if (Math.round(n * 100) < 1) return `${label} must be at least ₹0.01`
  return null
}
