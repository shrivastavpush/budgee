import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseQuickEntry } from './quickEntry.js'

// Tuesday 1 Dec 2026, local time.
const NOW = new Date(2026, 11, 1, 10, 0, 0)
const p = (s) => parseQuickEntry(s, NOW)

test('amount, name and default date/type', () => {
  const r = p('coffee 120')
  assert.equal(r.amount, 120)
  assert.equal(r.name, 'Coffee')
  assert.equal(r.type, 'expense')
  assert.equal(r.date, '2026-12-01')
  assert.equal(r.dateLabel, 'Today')
  assert.equal(r.complete, true)
})

test('amount first, currency marks and thousands separators', () => {
  assert.equal(p('₹1,250 groceries').amount, 1250)
  assert.equal(p('rs 99.50 snacks').amount, 99.5)
  assert.equal(p('groceries 1,250').name, 'Groceries')
})

test('k / lakh suffixes and income words', () => {
  const r = p('salary 85k')
  assert.equal(r.amount, 85000)
  assert.equal(r.type, 'income')
  assert.equal(p('bonus 1.5 lakh').amount, 150000)
  assert.equal(p('+500 gift').type, 'income')
})

test('relative dates', () => {
  assert.equal(p('coffee 120 yesterday').date, '2026-11-30')
  assert.equal(p('coffee 120 yesterday').dateLabel, 'Yesterday')
  assert.equal(p('3 days ago uber 250').date, '2026-11-28')
  assert.equal(p('lunch 200 on monday').date, '2026-11-30')
  assert.equal(p('lunch 200 last tuesday').date, '2026-11-24')
})

test('calendar dates, never in the future', () => {
  assert.equal(p('rent 18000 5 nov').date, '2026-11-05')
  assert.equal(p('rent 18000 nov 5').date, '2026-11-05')
  assert.equal(p('trip 5000 25 dec').date, '2025-12-25')
  assert.equal(p('rent 18000 5 nov').amount, 18000)
})

test('filler words are trimmed from the name', () => {
  assert.equal(p('spent 450 on dinner').name, 'Dinner')
  assert.equal(p('paid 800 for electricity bill').name, 'Electricity bill')
})

test('incomplete input is flagged', () => {
  assert.equal(p('coffee').complete, false)
  assert.equal(p('120').complete, false)
  assert.equal(p('').complete, false)
})
