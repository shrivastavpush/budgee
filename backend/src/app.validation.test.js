// HTTP-level checks through the real Express app. Validation runs before any
// database access, so no MongoDB is needed (requests that pass validation are
// not sent).
process.env.JWT_SECRET = 'x'.repeat(40)
process.env.NODE_ENV = 'test'

const { test, before, after } = require('node:test')
const assert = require('node:assert/strict')
const jwt = require('jsonwebtoken')
const createApp = require('./app')

let server
let base
const token = () =>
  jwt.sign(
    { id: '64b7f0c2e1a2b3c4d5e6f708', typ: 'access' },
    process.env.JWT_SECRET,
    { algorithm: 'HS256', expiresIn: '5m' }
  )

before(async () => {
  server = createApp().listen(0)
  await new Promise((r) => server.once('listening', r))
  base = `http://127.0.0.1:${server.address().port}`
})
after(() => server.close())

const call = async (method, path, { body, auth, headers = {} } = {}) => {
  const res = await fetch(base + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(auth ? { Authorization: `Bearer ${token()}` } : {}),
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  return { status: res.status, json: await res.json().catch(() => null) }
}

test('register: bad input is a 400 with a clear message', async () => {
  const r = await call('POST', '/api/v1/auth/register', {
    body: { fullName: 'A', email: 'nope', password: 'longenough1' },
  })
  assert.equal(r.status, 400)
  assert.equal(r.json.message, 'Enter a valid email address')
  assert.equal(r.json.errors[0].path, 'email')
})

test('login: missing and operator-object credentials are rejected', async () => {
  const missing = await call('POST', '/api/v1/auth/login', { body: {} })
  assert.equal(missing.status, 400)
  const injection = await call('POST', '/api/v1/auth/login', {
    body: { email: { $ne: null }, password: { $ne: null } },
  })
  assert.equal(injection.status, 400)
})

test('Google popup auth requires its CSRF header and an allowed origin', async () => {
  const missingHeader = await call('POST', '/api/v1/auth/google', {
    body: { code: 'unused' },
    headers: { Origin: 'https://budgeee.vercel.app' },
  })
  assert.equal(missingHeader.status, 403)
  assert.equal(
    missingHeader.json.message,
    'Google sign-in request could not be verified'
  )

  const missingOrigin = await call('POST', '/api/v1/auth/google', {
    body: { code: 'unused' },
    headers: { 'X-Requested-With': 'XmlHttpRequest' },
  })
  assert.equal(missingOrigin.status, 403)

  const allowedRequest = await call('POST', '/api/v1/auth/google', {
    body: {},
    headers: {
      Origin: 'https://budgeee.vercel.app',
      'X-Requested-With': 'XmlHttpRequest',
    },
  })
  assert.equal(allowedRequest.status, 400)
})

test('Google re-confirmation requires the popup CSRF header', async () => {
  const result = await call('POST', '/api/v1/auth/close-account', {
    body: { mode: 'delete', code: 'unused' },
    auth: true,
  })
  assert.equal(result.status, 403)
})

test('transactions: auth is checked before validation', async () => {
  const r = await call('POST', '/api/v1/income/add', { body: {} })
  assert.equal(r.status, 401)
})

test('transactions: invalid payloads get field-specific 400s', async () => {
  const cases = [
    [{ source: '', amount: 5, date: '2026-01-01' }, 'Source is required'],
    [
      { source: 'x', amount: 0, date: '2026-01-01' },
      'Amount must be a number greater than 0',
    ],
    [{ source: 'x', amount: 5, date: 'nope' }, 'A valid date is required'],
  ]
  for (const [body, message] of cases) {
    const r = await call('POST', '/api/v1/income/add', { body, auth: true })
    assert.equal(r.status, 400, message)
    assert.equal(r.json.message, message)
  }
  const e = await call('PATCH', '/api/v1/expense/64b7f0c2e1a2b3c4d5e6f708', {
    body: { category: '', amount: 5, date: '2026-01-01' },
    auth: true,
  })
  assert.equal(e.json.message, 'Category is required')
})

test('queries: bad search filters and sort are rejected', async () => {
  for (const qs of [
    'sort=random',
    'min=-5',
    'max=abc',
    'q=' + 'x'.repeat(101),
  ]) {
    const r = await call('GET', `/api/v1/income/get?${qs}`, { auth: true })
    assert.equal(r.status, 400, qs)
  }
})

test('queries: junk pagination and ranges are rejected', async () => {
  assert.equal(
    (await call('GET', '/api/v1/income/get?page=abc', { auth: true })).status,
    400
  )
  assert.equal(
    (await call('GET', '/api/v1/expense/get?from=garbage', { auth: true }))
      .status,
    400
  )
  assert.equal(
    (await call('GET', '/api/v1/income/downloadexcel?to=x', { auth: true }))
      .status,
    400
  )
})

test('budgets: auth first, then field-specific validation', async () => {
  assert.equal((await call('GET', '/api/v1/budget')).status, 401)
  const bad = await call('PUT', '/api/v1/budget', {
    body: { category: 'Food', limit: 0 },
    auth: true,
  })
  assert.equal(bad.status, 400)
  assert.equal(bad.json.message, 'Limit must be a number greater than 0')
  const noCat = await call('PUT', '/api/v1/budget', {
    body: { limit: 100 },
    auth: true,
  })
  assert.equal(noCat.json.message, 'Category is required')
})

test('recurring: auth first, then field-specific validation', async () => {
  assert.equal((await call('GET', '/api/v1/recurring')).status, 401)
  const today = new Date().toISOString().slice(0, 10)
  const base = {
    type: 'expense',
    name: 'Rent',
    amount: 100,
    frequency: 'monthly',
    startDate: today,
  }
  const cases = [
    [{ ...base, name: '' }, 'Name is required'],
    [
      { ...base, frequency: 'hourly' },
      'Frequency must be daily, weekly, monthly or yearly',
    ],
    [{ ...base, startDate: '2001-01-01' }, "Start date can't be in the past"],
  ]
  for (const [body, message] of cases) {
    const r = await call('POST', '/api/v1/recurring', { body, auth: true })
    assert.equal(r.status, 400, message)
    assert.equal(r.json.message, message)
  }
  const none = await call(
    'PATCH',
    '/api/v1/recurring/64b7f0c2e1a2b3c4d5e6f708',
    { body: {}, auth: true }
  )
  assert.equal(none.json.message, 'Nothing to update')
})
