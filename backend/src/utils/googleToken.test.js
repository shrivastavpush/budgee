const { test } = require('node:test')
const assert = require('node:assert/strict')
const crypto = require('crypto')
const jwt = require('jsonwebtoken')

process.env.GOOGLE_CLIENT_ID = 'client-123.apps.googleusercontent.com'
const { verifyGoogleToken } = require('./googleToken')

const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', {
  modulusLength: 2048,
})
const jwk = { ...publicKey.export({ format: 'jwk' }), kid: 'k1' }
globalThis.fetch = async () => ({
  ok: true,
  json: async () => ({ keys: [jwk] }),
})

const sign = (claims, opts = {}) =>
  jwt.sign(
    {
      sub: '1',
      email: 'Ada@Example.com',
      email_verified: true,
      name: 'Ada',
      ...claims,
    },
    privateKey,
    {
      algorithm: 'RS256',
      keyid: 'k1',
      issuer: 'https://accounts.google.com',
      audience: process.env.GOOGLE_CLIENT_ID,
      expiresIn: 60,
      ...opts,
    }
  )

test('accepts a valid Google token and lowercases the email', async () => {
  const p = await verifyGoogleToken(sign({}))
  assert.equal(p.email, 'ada@example.com')
  assert.equal(p.sub, '1')
})

test('rejects wrong audience, issuer, unverified email, expiry and bad signature', async () => {
  assert.equal(
    await verifyGoogleToken(sign({}, { issuer: 'https://evil' })),
    null
  )
  assert.equal(await verifyGoogleToken(sign({ email_verified: false })), null)
  assert.equal(await verifyGoogleToken(sign({}, { expiresIn: -10 })), null)
  assert.equal(await verifyGoogleToken(sign({}) + 'x'), null)
  assert.equal(await verifyGoogleToken('not-a-jwt'), null)
})

test('logs a safe reason when the token audience does not match', async () => {
  const warnings = []
  const originalWarn = console.warn
  console.warn = (...args) => warnings.push(args)
  try {
    assert.equal(await verifyGoogleToken(sign({}, { audience: 'other' })), null)
  } finally {
    console.warn = originalWarn
  }
  assert.deepEqual(warnings, [['[google-auth] rejected: audience_mismatch']])
})
