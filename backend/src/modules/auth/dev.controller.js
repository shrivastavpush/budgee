// LOCAL DEVELOPMENT ONLY. Wired up in auth.routes.js behind env.devAuthBypass
// (NODE_ENV=development + DEV_AUTH_BYPASS=true). Never reachable in production.
const crypto = require('crypto')
const User = require('./user.model')
const Income = require('../income/income.model')
const Expense = require('../expense/expense.model')
const { DAY } = require('../../utils/recurrence')
const { env } = require('../../config/env')
const { toPublicUser } = require('../../utils/userResponse')
const { signAccessToken, setRefreshCookie } = require('../../utils/tokens')

const DEMO_EMAIL = 'demo@budgee.local'

const daysAgo = (n) => new Date(Date.now() - n * DAY)

const EXPENSES = [
  ['🏠', 'Rent', 18000, 28],
  ['🛒', 'Groceries', 2450, 1],
  ['🍔', 'Food', 640, 2],
  ['🚗', 'Travel', 1200, 4],
  ['💡', 'Bills', 2100, 6],
  ['🎬', 'Entertainment', 799, 8],
  ['🛒', 'Groceries', 3100, 11],
  ['🍔', 'Food', 920, 13],
  ['🩺', 'Health', 1500, 17],
  ['🚗', 'Travel', 860, 20],
  ['🍔', 'Food', 540, 23],
  ['🎁', 'Gifts', 2200, 26],
]

const INCOMES = [
  ['💼', 'Salary', 85000, 3],
  ['📈', 'Investments', 6400, 14],
  ['💻', 'Freelance', 18000, 25],
  ['💼', 'Salary', 85000, 33],
  ['🎁', 'Bonus', 12000, 48],
]

const seedIfEmpty = async (userId) => {
  const [hasIncome, hasExpense] = await Promise.all([
    Income.exists({ userId }),
    Expense.exists({ userId }),
  ])
  if (!hasIncome) {
    await Income.insertMany(
      INCOMES.map(([icon, source, amount, d]) => ({
        userId,
        icon,
        source,
        amountCents: amount * 100,
        date: daysAgo(d),
      }))
    )
  }
  if (!hasExpense) {
    await Expense.insertMany(
      EXPENSES.map(([icon, category, amount, d]) => ({
        userId,
        icon,
        category,
        amountCents: amount * 100,
        date: daysAgo(d),
      }))
    )
  }
}

const LOOPBACK = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1'])

exports.devLogin = async (req, res) => {
  // Defence in depth: only the machine itself may use this, even in a dev setup.
  if (!env.devAuthBypass || !LOOPBACK.has(req.socket.remoteAddress)) {
    return res.status(404).json({ message: 'Route not found' })
  }
  try {
    let user = await User.findOne({ email: DEMO_EMAIL })
    if (!user) {
      user = await User.create({
        fullName: 'Demo User',
        email: DEMO_EMAIL,
        // Random: nobody can log in with a password, only via this dev route.
        password: crypto.randomBytes(24).toString('hex'),
      })
    }
    await seedIfEmpty(user._id)
    setRefreshCookie(res, user._id, user.tokenVersion ?? 0)
    res.json({
      id: user._id,
      user: toPublicUser(user),
      token: signAccessToken(user._id),
    })
  } catch (error) {
    console.error('Dev login error:', error)
    res.status(500).json({ message: 'Dev login failed' })
  }
}
