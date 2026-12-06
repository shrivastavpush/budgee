const { test } = require('node:test')
const assert = require('node:assert/strict')
const schemas = require('./auth.schemas')
const { register, login } = schemas

const msg = (schema, input) => {
  const r = schema.safeParse(input)
  return r.success ? null : r.error.issues[0].message
}

test('register trims the name and lowercases the email', () => {
  const out = register.parse({
    fullName: '  Ada Lovelace ',
    email: '  Ada@Example.COM ',
    password: 'longenough1',
  })
  assert.deepEqual(out, {
    fullName: 'Ada Lovelace',
    email: 'ada@example.com',
    password: 'longenough1',
  })
})

test('register reports the same messages the API always used', () => {
  const ok = { fullName: 'A', email: 'a@b.co', password: 'longenough1' }
  assert.equal(msg(register, {}), 'All fields are required')
  assert.equal(
    msg(register, { ...ok, fullName: '   ' }),
    'All fields are required'
  )
  assert.equal(
    msg(register, { ...ok, fullName: 'x'.repeat(101) }),
    'Name can be up to 100 characters'
  )
  assert.equal(
    msg(register, { ...ok, email: 'nope' }),
    'Enter a valid email address'
  )
  assert.equal(
    msg(register, { ...ok, email: `${'a'.repeat(250)}@b.co` }),
    'Enter a valid email address'
  )
  assert.equal(
    msg(register, { ...ok, password: 'short' }),
    'Password must be at least 8 characters'
  )
  assert.equal(
    msg(register, { ...ok, password: 'p'.repeat(73) }),
    'Password must be at most 72 characters'
  )
})

test('register rejects operator objects and non-strings', () => {
  const ok = { fullName: 'A', email: 'a@b.co', password: 'longenough1' }
  assert.ok(msg(register, { ...ok, email: { $ne: null } }))
  assert.ok(msg(register, { ...ok, password: ['x'] }))
  assert.ok(msg(register, { ...ok, fullName: 5 }))
})

test('login has no length rules (does not leak the password policy)', () => {
  assert.deepEqual(login.parse({ email: ' A@B.co ', password: 'x' }), {
    email: 'a@b.co',
    password: 'x',
  })
  assert.equal(msg(login, { email: 'a@b.co' }), 'All fields are required')
  assert.equal(
    msg(login, { email: { $gt: '' }, password: 'x' }),
    'All fields are required'
  )
})

test('profile update takes a name or photo removal, never the email', () => {
  assert.deepEqual(schemas.updateProfile.parse({ fullName: '  Asha ' }), {
    fullName: 'Asha',
  })
  assert.deepEqual(schemas.updateProfile.parse({ profileImageUrl: null }), {
    profileImageUrl: null,
  })
  assert.ok(!schemas.updateProfile.safeParse({}).success)
  assert.ok(!schemas.updateProfile.safeParse({ email: 'a@b.co' }).success)
  assert.ok(!schemas.updateProfile.safeParse({ fullName: ' ' }).success)
})

test('change password needs a different, valid new password', () => {
  const ok = { currentPassword: 'password123', newPassword: 'password456' }
  assert.ok(schemas.changePassword.safeParse(ok).success)
  assert.ok(
    !schemas.changePassword.safeParse({ ...ok, newPassword: 'password123' })
      .success
  )
  assert.ok(
    !schemas.changePassword.safeParse({ ...ok, newPassword: 'short' }).success
  )
})

test('closeAccount needs a mode and a way to confirm identity', () => {
  const { closeAccount } = schemas
  assert.equal(closeAccount.safeParse({ mode: 'delete' }).success, false)
  assert.equal(
    closeAccount.safeParse({ mode: 'erase', password: 'x' }).success,
    false
  )
  assert.equal(
    closeAccount.safeParse({ mode: 'deactivate', password: 'x' }).success,
    true
  )
  assert.equal(
    closeAccount.safeParse({ mode: 'delete', code: 'oauth-code' }).success,
    true
  )
})

test('Google sign-in requires an authorization code', () => {
  const { google } = schemas
  assert.equal(google.safeParse({ code: 'oauth-code' }).success, true)
  assert.equal(google.safeParse({ credential: 'id-token' }).success, false)
  assert.equal(google.safeParse({ code: '' }).success, false)
})
