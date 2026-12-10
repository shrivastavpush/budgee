// Bank statements put one long narration in a single column ("UPI-SWIGGY-1234@ybl-
// Dinner"). Budgee wants a short category plus a note, so this picks the category and
// the caller keeps the full text as the note.

// First match wins, and only rules of the row's own type apply: "interest" on a debit
// is a loan, on a credit it is earned. Names are the starter categories, so they line
// up with accounts that kept them (matching is case-insensitive downstream).
const E = 'expense'
const I = 'income'
const RULES = [
  [
    E,
    /\b(swiggy|zomato|restaurant|cafe|dominos|mcdonald|kfc|pizza|bakery|eats)\b/i,
    'Food',
  ],
  [
    E,
    /\b(bigbasket|blinkit|zepto|instamart|dmart|grocery|groceries|supermarket)\b/i,
    'Groceries',
  ],
  [
    E,
    /\b(uber|ola|rapido|metro|irctc|petrol|fuel|fastag|indigo|airlines?|redbus|bus|taxi|cab)\b/i,
    'Travel',
  ],
  [
    E,
    /\b(electricity|bescom|water|gas|recharge|airtel|jio|vodafone|broadband|wifi|postpaid|bill)\b/i,
    'Bills',
  ],
  [E, /\b(amazon|flipkart|myntra|ajio|meesho|nykaa|shopping)\b/i, 'Shopping'],
  [
    E,
    /\b(pharmacy|pharmeasy|apollo|medplus|hospital|clinic|doctor|diagnostic|lab)\b/i,
    'Health',
  ],
  [
    E,
    /\b(netflix|spotify|hotstar|prime video|youtube|subscription)\b/i,
    'Subscriptions',
  ],
  [E, /\b(bookmyshow|movie|cinema)\b/i, 'Entertainment'],
  [E, /\b(school|college|tuition|udemy|coursera|course)\b/i, 'Education'],
  [E, /\b(insurance|lic|premium|mediclaim)\b/i, 'Insurance'],
  [E, /\b(rent|landlord)\b/i, 'Rent'],
  [I, /\b(salary|payroll|stipend)\b/i, 'Salary'],
  [I, /\b(freelance|invoice|consulting)\b/i, 'Freelance'],
  [I, /\b(dividend|mutual fund|sip|stocks?)\b/i, 'Investments'],
  [I, /\b(interest|int\.? ?pd|int credit)\b/i, 'Interest'],
  [I, /\b(refund|cashback|reversal|reimburse\w*)\b/i, 'Refunds'],
  [I, /\b(rent|tenant|rental)\b/i, 'Rental income'],
  [I, /\bbonus\b/i, 'Bonus'],
]

// Payment-rail noise that says how it was paid, not what for.
const NOISE =
  /^(upi|neft|imps|rtgs|pos|atm|ach|nach|ecs|chq|cheque|cash|txn|ref|no|to|from|by|payment|paid|transfer|trf|debit|credit|card|dr|cr|ybl|okhdfcbank|oksbi|okaxis|paytm|ibl|axl)$/i

const MAX_WORDS = 2

const titleCase = (s) =>
  s.toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase())

// Returns a short category for a narration, or '' when nothing useful is left.
const categoryFromText = (raw, type) => {
  const text = String(raw ?? '').trim()
  if (!text) return ''
  for (const [kind, pattern, name] of RULES) {
    if (kind === type && pattern.test(text)) return name
  }
  const words = text
    .replace(/@\S+/g, ' ') // UPI handles
    .split(/[^A-Za-z]+/) // drops digits, reference numbers and separators
    .filter((w) => w.length > 2 && !NOISE.test(w))
  return words.length ? titleCase(words.slice(0, MAX_WORDS).join(' ')) : ''
}

module.exports = { categoryFromText }
