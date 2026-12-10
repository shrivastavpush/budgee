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

const more = {
  // food & drink
  Biryani: '🍛',
  'Masala dosa': '🍛',
  Maggi: '🍜',
  'Ice cream': '🍰',
  'Birthday cake': '🎁', // the occasion wins over the cake
  Lassi: '🥤',
  Whisky: '🍺',
  Swiggy: '🍽️',
  Dmart: '🛒',
  'Chai and snacks': '☕',
  // transport
  Rapido: '🚕',
  'Auto rickshaw': '🚕',
  IRCTC: '🚆',
  FASTag: '🚆',
  Motorcycle: '🏍️',
  'Car wash': '🚗',
  Indigo: '✈️',
  // home & bills
  Broadband: '📶',
  'Tata Play': '📡',
  'Gas cylinder': '🔥',
  Plumber: '🔧',
  Maid: '🧹',
  Dhobi: '🧺',
  // money
  'Gold coin': '🪙',
  'Fixed deposit': '🏦',
  'Home loan EMI': '🏦',
  'Credit card bill': '🏦',
  PhonePe: '💸',
  'ATM withdrawal': '🏧',
  'Cash received': '💵',
  Udhaar: '🤝',
  // life
  Spotify: '🎵',
  'Prime Video': '📺',
  Hotstar: '📺',
  Github: '☁️',
  Laptop: '🖥️',
  Headphones: '🎧',
  Sneakers: '👟',
  Spectacles: '👓',
  Diwali: '🪔',
  Donation: '🙏',
  Wedding: '🎁',
  Football: '⚽',
  Barber: '💄',
  Pharmeasy: '🩺',
  Dawai: '🩺',
  Daycare: '🧸',
  Misc: '📌',
}

for (const [name, emoji] of Object.entries(more)) {
  test(`vocabulary: "${name}" -> ${emoji}`, () =>
    assert.equal(emojiFor(name), emoji))
}

test('natural phrases around the keyword still match', () => {
  assert.equal(emojiFor('Paid for electricity bill'), '💡')
  assert.equal(emojiFor("McDonald's"), '🍕')
  assert.equal(emojiFor('uber ride to airport'), '🚕')
  assert.equal(emojiFor("Mom's birthday"), '🎁')
  assert.equal(emojiFor('Wi-Fi recharge'), '📶')
  assert.equal(emojiFor('wi fi'), '📶')
})

test('one typo is forgiven in longer words', () => {
  assert.equal(emojiFor('Groceris'), '🛒')
  assert.equal(emojiFor('Electrcity'), '💡')
  assert.equal(emojiFor('Resturant'), '🍽️')
  assert.equal(emojiFor('Pharmcy'), '🩺')
  assert.equal(emojiFor('Netflx'), '📺')
})

test('typo matching never turns unrelated or short words into something else', () => {
  assert.equal(emojiFor('Salad'), null) // not "salary"
  assert.equal(emojiFor('Dan'), null) // a name, not "donation"
  assert.equal(emojiFor('Cartoon'), null)
  assert.equal(emojiFor('Carpenter'), null)
  assert.equal(emojiFor('Tuesday'), null)
})

test('type keeps income meanings off expenses', () => {
  assert.equal(emojiFor('Rent', 'income'), '🏘️')
  assert.equal(emojiFor('Rent', 'expense'), '🏠')
  assert.equal(emojiFor('Rent'), '🏠')
  assert.equal(emojiFor('Salary', 'income'), '💼')
  assert.equal(emojiFor('Salary', 'expense'), null)
  assert.equal(emojiFor('Groceries', 'expense'), '🛒')
})
