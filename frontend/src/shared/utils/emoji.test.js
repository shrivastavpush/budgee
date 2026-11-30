import { test } from 'node:test'
import assert from 'node:assert/strict'
import { emojiFor } from './emoji.js'

const cases = {
  // income
  Salary: '💼',
  'Salary - November': '💼',
  Freelance: '💻',
  Investments: '📈',
  'Mutual Fund SIP': '📈',
  'Rent received': '🏘️',
  Bonus: '🎉',
  Dividend: '💰',
  Cashback: '↩️',
  // housing & bills
  Rent: '🏠',
  Electricity: '💡',
  'Water bill': '💧',
  Wifi: '📶',
  'Mobile recharge': '📱',
  Insurance: '🛡️',
  EMI: '🏦',
  Bills: '🧾',
  // food
  Groceries: '🛒',
  Grocery: '🛒',
  Food: '🍽️',
  Zomato: '🍽️',
  Coffee: '☕',
  Pizza: '🍕',
  // transport
  Fuel: '⛽',
  Petrol: '⛽',
  Uber: '🚕',
  Flights: '✈️',
  Hotel: '🏨',
  Metro: '🚆',
  Travel: '🧳',
  Car: '🚗',
  // lifestyle
  Shopping: '🛍️',
  Clothes: '👕',
  Gym: '🏋️',
  Entertainment: '🎬',
  Netflix: '📺',
  Subscriptions: '📺',
  Gifts: '🎁',
  Pets: '🐾',
  // health & learning
  Health: '🩺',
  Pharmacy: '🩺',
  'School fees': '🎓',
  Education: '🎓',
}

for (const [name, emoji] of Object.entries(cases)) {
  test(`"${name}" -> ${emoji}`, () => assert.equal(emojiFor(name), emoji))
}

test('matching ignores case, spacing and plural endings', () => {
  assert.equal(emojiFor('  GROCERIES  '), '🛒')
  assert.equal(emojiFor('cars'), '🚗')
  assert.equal(emojiFor('Movies'), '🎬')
})

test('whole words only: look-alikes do not match', () => {
  assert.equal(emojiFor('Carpenter'), null) // not "car"
  assert.equal(emojiFor('Busy'), null) // not "bus"
  assert.equal(emojiFor('Barrier'), null) // not "bar"
  assert.equal(emojiFor('Teamwork'), null) // not "tea"
})

test('first rule wins, so specific phrases beat general words', () => {
  assert.equal(emojiFor('Rent received'), '🏘️') // not 🏠
  assert.equal(emojiFor('School fees'), '🎓') // not 🧾
  assert.equal(emojiFor('Bus travel'), '🚆')
})

test('Hinglish and accented names work', () => {
  assert.equal(emojiFor('Kirana'), '🛒')
  assert.equal(emojiFor('Bijli'), '💡')
  assert.equal(emojiFor('Kiraya'), '🏠')
  assert.equal(emojiFor('Café'), '☕')
})

test('unknown, empty and non-string input give null (caller falls back)', () => {
  assert.equal(emojiFor('Xyzzy'), null)
  assert.equal(emojiFor(''), null)
  assert.equal(emojiFor('   '), null)
  assert.equal(emojiFor(null), null)
  assert.equal(emojiFor(undefined), null)
  assert.equal(emojiFor({ $ne: 1 }), null)
})
