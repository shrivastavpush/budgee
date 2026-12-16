const Income = require('../income/income.model')
const Expense = require('../expense/expense.model')
const { toObjectId } = require('../../utils/objectId')
const { fromCents, CURRENCY } = require('../../utils/money')
const { DAY } = require('../../utils/recurrence')
const { catchUp } = require('../recurring/recurring.catchup')
const { listGroups } = require('../group/group.service')
const { sendError, MESSAGES } = require('../../utils/http')

const WINDOW_TRANSACTION_LIMIT = 10
const RECENT_TRANSACTION_LIMIT = 5
const BREAKDOWN_LIMIT = 8
const WINDOW_DAYS = 30
const MONTH_CARDS = 3
const GROUP_CARDS = 3
// A month in the user's zone can start up to 14h before / end 12h after its UTC edges.
const TZ_SLACK = 36 * 60 * 60 * 1000

// 'YYYY-MM' keys for the current and previous months as the user sees them.
const recentMonthKeys = (timezone, count) => {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
  }).formatToParts(new Date())
  const y = Number(parts.find((p) => p.type === 'year').value)
  const m = Number(parts.find((p) => p.type === 'month').value)
  return Array.from({ length: count }, (_, i) => {
    const index = y * 12 + (m - 1) - i
    return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, '0')}`
  })
}

const monthStartUtc = (key) => {
  const [y, m] = key.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, 1))
}

// Income and expense totals for each of the given months.
const monthTotals = async (userId, keys, timezone) => {
  const lo = new Date(monthStartUtc(keys[keys.length - 1]).getTime() - TZ_SLACK)
  const pipeline = [
    { $match: { userId, date: { $gte: lo } } },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m', date: '$date', timezone } },
        cents: { $sum: '$amountCents' },
        count: { $sum: 1 },
      },
    },
  ]
  const [inc, exp] = await Promise.all([
    Income.aggregate(pipeline),
    Expense.aggregate(pipeline),
  ])
  const at = (rows, key) => rows.find((r) => r._id === key)
  return keys.map((key) => {
    const i = at(inc, key)
    const e = at(exp, key)
    return {
      month: key,
      income: fromCents(i?.cents),
      expense: fromCents(e?.cents),
      net: fromCents((i?.cents ?? 0) - (e?.cents ?? 0)),
      count: (i?.count ?? 0) + (e?.count ?? 0),
    }
  })
}

const incomeFields = {
  _id: 1,
  source: 1,
  amount: { $divide: ['$amountCents', 100] },
  date: 1,
  icon: 1,
  note: 1,
}

const expenseFields = {
  _id: 1,
  category: 1,
  amount: { $divide: ['$amountCents', 100] },
  date: 1,
  icon: 1,
  note: 1,
}

// One aggregation per collection (several facets) instead of one per number.
// `nameField` is the grouping label ('source' | 'category'); `timezone` decides
// which calendar day a transaction belongs to (matches what the user sees).
const summary = (userId, since, fields, type, nameField, timezone) => [
  { $match: { userId } },
  {
    $facet: {
      all: [{ $group: { _id: null, total: { $sum: '$amountCents' } } }],
      windowTotal: [
        { $match: { date: { $gte: since } } },
        { $group: { _id: null, total: { $sum: '$amountCents' } } },
      ],
      // Display list only; charts use `daily` / `breakdown` below.
      windowTransactions: [
        { $match: { date: { $gte: since } } },
        { $sort: { date: -1 } },
        { $limit: WINDOW_TRANSACTION_LIMIT },
        { $project: { ...fields, type: { $literal: type } } },
      ],
      // Whole-window daily totals, grouped by the user's calendar day.
      daily: [
        { $match: { date: { $gte: since } } },
        {
          $group: {
            _id: {
              $dateToString: { format: '%Y-%m-%d', date: '$date', timezone },
            },
            total: { $sum: '$amountCents' },
          },
        },
        { $sort: { _id: 1 } },
      ],
      breakdown: [
        { $match: { date: { $gte: since } } },
        {
          $group: {
            _id: '$' + nameField,
            total: { $sum: '$amountCents' },
            icon: { $last: '$icon' },
          },
        },
        { $sort: { total: -1 } },
        { $limit: BREAKDOWN_LIMIT },
      ],
      recent: [
        { $sort: { date: -1 } },
        { $limit: RECENT_TRANSACTION_LIMIT },
        { $project: { ...fields, type: { $literal: type } } },
      ],
    },
  },
]

// A 30-day window block: totals plus chart-ready aggregates.
const windowBlock = (part) => ({
  total: fromCents(part.windowTotal?.[0]?.total),
  transactions: part.windowTransactions || [],
  daily: (part.daily || []).map((d) => ({
    date: d._id,
    amount: fromCents(d.total),
  })),
  breakdown: (part.breakdown || []).map((b) => ({
    name: b._id || 'Other',
    icon: b.icon || null,
    amount: fromCents(b.total),
  })),
})

exports.getDashboardData = async (req, res, next) => {
  try {
    const userObjectId = toObjectId(req.user.id)
    const since = new Date(Date.now() - WINDOW_DAYS * DAY)
    const timezone = req.valid.query.tz
    await catchUp(userObjectId) // create any recurring items that came due

    const [[income = {}], [expense = {}], months, groups] = await Promise.all([
      Income.aggregate(
        summary(userObjectId, since, incomeFields, 'income', 'source', timezone)
      ),
      Expense.aggregate(
        summary(
          userObjectId,
          since,
          expenseFields,
          'expense',
          'category',
          timezone
        )
      ),
      monthTotals(
        userObjectId,
        recentMonthKeys(timezone, MONTH_CARDS),
        timezone
      ),
      listGroups(userObjectId, { limit: GROUP_CARDS }),
    ])

    const incomeCents = income.all?.[0]?.total ?? 0
    const expenseCents = expense.all?.[0]?.total ?? 0
    const totalIncome = fromCents(incomeCents)
    const totalExpense = fromCents(expenseCents)

    const recentTransactions = [
      ...(income.recent || []),
      ...(expense.recent || []),
    ]
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, RECENT_TRANSACTION_LIMIT)

    res.json({
      currency: CURRENCY,
      // Subtract in integer cents: float subtraction drifts (0.3 - 0.1).
      totalBalance: fromCents(incomeCents - expenseCents),
      totalIncome,
      totalExpense,
      last30DaysExpenses: windowBlock(expense),
      last30DaysIncome: windowBlock(income),
      recentTransactions,
      months, // newest first: this month and the two before it
      groups, // the most recently active trips/groups, with their totals
    })
  } catch (error) {
    next(error)
  }
}

// Everything about one month: totals, where the money went, the biggest items.
const monthSide = (userId, month, timezone, nameField, fields, type) => {
  const lo = new Date(monthStartUtc(month).getTime() - TZ_SLACK)
  const hi = new Date(
    Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 1) + TZ_SLACK
  )
  return [
    { $match: { userId, date: { $gte: lo, $lt: hi } } },
    {
      $match: {
        $expr: {
          $eq: [
            { $dateToString: { format: '%Y-%m', date: '$date', timezone } },
            month,
          ],
        },
      },
    },
    {
      $facet: {
        total: [
          {
            $group: {
              _id: null,
              cents: { $sum: '$amountCents' },
              count: { $sum: 1 },
            },
          },
        ],
        breakdown: [
          {
            $group: {
              _id: '$' + nameField,
              cents: { $sum: '$amountCents' },
              count: { $sum: 1 },
              icon: { $last: '$icon' },
            },
          },
          { $sort: { cents: -1 } },
          { $limit: BREAKDOWN_LIMIT },
        ],
        biggest: [
          { $sort: { amountCents: -1 } },
          { $limit: 3 },
          { $project: { ...fields, type: { $literal: type } } },
        ],
        daily: [
          {
            $group: {
              _id: {
                $dateToString: { format: '%Y-%m-%d', date: '$date', timezone },
              },
              cents: { $sum: '$amountCents' },
            },
          },
          { $sort: { _id: 1 } },
        ],
      },
    },
  ]
}

const sideBlock = (part = {}) => ({
  total: fromCents(part.total?.[0]?.cents),
  count: part.total?.[0]?.count ?? 0,
  breakdown: (part.breakdown || []).map((b) => ({
    name: b._id || 'Other',
    icon: b.icon || null,
    amount: fromCents(b.cents),
    count: b.count,
  })),
  biggest: part.biggest || [],
  daily: (part.daily || []).map((d) => ({
    date: d._id,
    amount: fromCents(d.cents),
  })),
})

exports.getMonthDetail = async (req, res, next) => {
  try {
    const userId = toObjectId(req.user?.id)
    if (!userId) return sendError(res, 401, MESSAGES.signIn)
    const { month, tz } = req.valid.query
    const [[income], [expense]] = await Promise.all([
      Income.aggregate(
        monthSide(userId, month, tz, 'source', incomeFields, 'income')
      ),
      Expense.aggregate(
        monthSide(userId, month, tz, 'category', expenseFields, 'expense')
      ),
    ])
    const inc = sideBlock(income)
    const exp = sideBlock(expense)
    res.json({
      month,
      income: inc,
      expense: exp,
      net: Math.round((inc.total - exp.total) * 100) / 100,
    })
  } catch (error) {
    next(error)
  }
}
