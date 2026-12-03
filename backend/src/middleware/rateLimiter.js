const rateLimit = require('express-rate-limit')
const { createLimiterStore } = require('../config/redis')

// Uses Redis when REDIS_URL is set (shared across instances), else in-memory.
const base = { standardHeaders: true, legacyHeaders: false }

const make = (name, options) =>
  rateLimit({ ...base, ...options, store: createLimiterStore(name) })

// Brute-force protection: only failed attempts count, keyed by IP.
const authLimiter = make('auth', {
  windowMs: 15 * 60 * 1000,
  limit: 20,
  skipSuccessfulRequests: true,
  message: {
    message: 'Too many attempts. Please try again in 15 minutes',
    code: 'RATE_LIMITED',
  },
})

// Sign-ups: only failures count (a taken email is the signal an attacker is probing),
// and the cap is far lower than for logins.
const registerLimiter = make('register', {
  windowMs: 60 * 60 * 1000,
  limit: 8,
  skipSuccessfulRequests: true,
  message: {
    message: 'Too many attempts. Please try again later',
    code: 'RATE_LIMITED',
  },
})

// Per-account brute-force protection: the per-IP limit above does not stop an attacker
// who rotates IPs against one email, so failed logins also count against the account.
const loginAccountLimiter = make('login-account', {
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  keyGenerator: (req) => `acct:${req.valid?.body?.email ?? 'unknown'}`,
  message: {
    message: 'Too many attempts. Please try again in 15 minutes',
    code: 'RATE_LIMITED',
  },
})

// Changing a password asks for the current one, so a stolen access token could be used
// to guess it. Failed attempts count against the signed-in account (not just the IP).
const passwordChangeLimiter = make('password-change', {
  windowMs: 15 * 60 * 1000,
  limit: 5,
  skipSuccessfulRequests: true,
  keyGenerator: (req) => `pwd:${req.user?.id ?? 'unknown'}`,
  message: {
    message: 'Too many attempts. Please try again in 15 minutes',
    code: 'RATE_LIMITED',
  },
})

// General API traffic (dashboard loads fire several calls per page view).
const apiLimiter = make('api', {
  windowMs: 15 * 60 * 1000,
  limit: 600,
  message: {
    message: 'Too many requests. Please try again in a moment',
    code: 'RATE_LIMITED',
  },
})

const uploadLimiter = make('upload', {
  windowMs: 60 * 60 * 1000,
  limit: 10,
  message: {
    message: 'Too many uploads. Please try again later',
    code: 'RATE_LIMITED',
  },
})

module.exports = {
  authLimiter,
  registerLimiter,
  loginAccountLimiter,
  passwordChangeLimiter,
  apiLimiter,
  uploadLimiter,
}
