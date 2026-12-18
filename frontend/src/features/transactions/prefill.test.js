import test from 'node:test'
import assert from 'node:assert/strict'
import { amountFromText, isShare, parsePrefill } from './prefill.js'

const p = (q) => new URLSearchParams(q)

test('reads name, amount and note from a link', () => {
  assert.deepEqual(parsePrefill(p('add=expense&name=Chai&amount=20&note=hi')), {
    name: 'Chai',
    amount: 20,
    note: 'hi',
  })
})

test('drops invalid amounts', () => {
  for (const a of ['abc', '-5', '0', '1e12', '']) {
    assert.equal(parsePrefill(p(`amount=${a}`)).amount, undefined)
  }
})

test('finds a rupee amount in shared text', () => {
  assert.equal(amountFromText('Rs. 1,250.50 debited at Swiggy'), 1250.5)
  assert.equal(amountFromText('Paid ₹99 to Metro'), 99)
  assert.equal(amountFromText('INR 40 spent'), 40)
  assert.equal(amountFromText('order #12345 placed'), undefined)
})

test('a share fills the note and amount; link needs no add param', () => {
  const q = p('title=Swiggy&text=Rs 320 paid')
  assert.equal(isShare(q), true)
  assert.deepEqual(parsePrefill(q), { amount: 320, note: 'Swiggy' })
  assert.equal(isShare(p('add=expense&title=x')), false)
})

test('trims and caps long text', () => {
  assert.equal(parsePrefill(p(`name=${'a'.repeat(300)}`)).name.length, 100)
})
