import { test } from 'node:test'
import assert from 'node:assert/strict'
import { checkPin, makePinRecord } from './pin.js'

test('correct PIN verifies, wrong PIN does not', async () => {
  const rec = await makePinRecord('4821')
  assert.equal(await checkPin('4821', rec), true)
  assert.equal(await checkPin('4822', rec), false)
  assert.equal(await checkPin('', rec), false)
  assert.equal(await checkPin('4821', null), false)
})

test('the PIN is not stored and salts differ per record', async () => {
  const a = await makePinRecord('1111')
  const b = await makePinRecord('1111')
  assert.ok(!JSON.stringify(a).includes('1111'))
  assert.notEqual(a.salt, b.salt)
  assert.notEqual(a.hash, b.hash)
})
