const { z } = require('zod')

const MIN_PASSWORD_LENGTH = 8
const MAX_PASSWORD_LENGTH = 72 // bcrypt ignores bytes past 72
const MAX_EMAIL_LENGTH = 254
const MAX_NAME_LENGTH = 100
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const REQUIRED = 'All fields are required'

const email = z
  .string({ error: REQUIRED })
  .trim()
  .min(1, REQUIRED)
  .max(MAX_EMAIL_LENGTH, 'Enter a valid email address')
  .regex(EMAIL_REGEX, 'Enter a valid email address')
  .transform((v) => v.toLowerCase())

const register = z.object({
  fullName: z
    .string({ error: REQUIRED })
    .trim()
    .min(1, REQUIRED)
    .max(MAX_NAME_LENGTH, 'Enter a valid name'),
  email,
  password: z
    .string({ error: REQUIRED })
    .min(1, REQUIRED)
    .min(
      MIN_PASSWORD_LENGTH,
      `Password must be at least ${MIN_PASSWORD_LENGTH} characters`
    )
    .max(
      MAX_PASSWORD_LENGTH,
      `Password must be at most ${MAX_PASSWORD_LENGTH} characters`
    ),
})

// Login deliberately has no length rules: they would leak the password policy.
const login = z.object({
  email: z
    .string({ error: REQUIRED })
    .trim()
    .min(1, REQUIRED)
    .transform((v) => v.toLowerCase()),
  password: z.string({ error: REQUIRED }).min(1, REQUIRED),
})

module.exports = { register, login }
