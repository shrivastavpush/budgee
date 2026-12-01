const { test } = require('node:test')
const assert = require('node:assert/strict')

const load = (envVars) => {
  const keys = ['NODE_ENV', 'SAME_ORIGIN_PROXY']
  const saved = Object.fromEntries(keys.map((k) => [k, process.env[k]]))
  Object.assign(process.env, envVars)
  for (const id of Object.keys(require.cache))
    if (/src[\\/](config[\\/]env|utils[\\/]tokens)\.js$/.test(id))
      delete require.cache[id]
  const { cookieOptions } = require('./tokens')
  const out = cookieOptions()
  for (const k of keys)
    saved[k] === undefined ? delete process.env[k] : (process.env[k] = saved[k])
  return out
}

test('refresh cookie is SameSite=None; Secure when the API is on another site', () => {
  const c = load({ NODE_ENV: 'production', SAME_ORIGIN_PROXY: 'false' })
  assert.equal(c.sameSite, 'none')
  assert.equal(c.secure, true)
  assert.equal(c.httpOnly, true)
})

test('behind the same-origin proxy it tightens to Strict', () => {
  const c = load({ NODE_ENV: 'production', SAME_ORIGIN_PROXY: 'true' })
  assert.equal(c.sameSite, 'strict')
  assert.equal(c.secure, true)
})

test('local development keeps Lax and no Secure flag', () => {
  const c = load({ NODE_ENV: 'development', SAME_ORIGIN_PROXY: 'false' })
  assert.equal(c.sameSite, 'lax')
  assert.equal(c.secure, false)
})
