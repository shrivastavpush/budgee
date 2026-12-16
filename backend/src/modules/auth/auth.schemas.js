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
    .max(MAX_NAME_LENGTH, 'Name can be up to 100 characters'),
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

const password = z
  .string({ error: REQUIRED })
  .min(1, REQUIRED)
  .min(
    MIN_PASSWORD_LENGTH,
    `Password must be at least ${MIN_PASSWORD_LENGTH} characters`
  )
  .max(
    MAX_PASSWORD_LENGTH,
    `Password must be at most ${MAX_PASSWORD_LENGTH} characters`
  )

// Name and photo only: the email is the account's identity and never changes here.
// A photo is set by uploading one; the only value accepted here is null (remove it).
const updateProfile = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(1, 'Enter your name')
      .max(MAX_NAME_LENGTH, 'Name can be up to 100 characters')
      .optional(),
    profileImageUrl: z.null().optional(),
  })
  .strict()
  .refine((v) => Object.keys(v).length > 0, 'Change at least one thing to save')

const changePassword = z
  .object({
    currentPassword: z.string({ error: REQUIRED }).min(1, REQUIRED),
    newPassword: password,
  })
  .refine((v) => v.currentPassword !== v.newPassword, {
    message: 'Choose a password different from the current one',
    path: ['newPassword'],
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

const google = z.object({
  code: z.string({ error: REQUIRED }).min(1, REQUIRED).max(4096),
})

// Pause (reversible) or erase (permanent) the account. The caller proves it is them
// with the password or, for Google accounts, a fresh Google authorization code.
const closeAccount = z
  .object({
    mode: z.enum(['deactivate', 'delete'], { error: 'Choose what to do' }),
    password: z.string().max(MAX_PASSWORD_LENGTH).optional(),
    code: z.string().max(4096).optional(),
  })
  .refine((v) => v.password || v.code, {
    message: 'Confirm it is you with your password',
    path: ['password'],
  })

module.exports = {
  register,
  login,
  google,
  closeAccount,
  updateProfile,
  changePassword,
}
