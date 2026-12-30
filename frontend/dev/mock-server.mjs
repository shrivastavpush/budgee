// Dependency-free in-memory API for running the UI without MongoDB.
// Start with `npm run dev:mock`. Data resets whenever the process restarts.
import http from 'node:http'

const DAY = 864e5
const iso = (n) => new Date(Date.now() - n * DAY).toISOString()
const inDays = (n) => new Date(Date.now() + n * DAY).toISOString()
let seq = 100

const expenses = [
  ['Rent', 18000, 28, 'Monthly rent'],
  ['Groceries', 2450, 1, 'Weekly pantry run'],
  ['Food', 640, 2, 'Lunch with the team'],
  ['Travel', 1200, 4, 'Airport cab'],
  ['Bills', 2100, 6, 'Electricity and internet'],
  ['Entertainment', 799, 8, 'Movie tickets'],
  ['Groceries', 3100, 11, 'Monthly stock-up'],
  ['Food', 920, 13, 'Dinner with friends'],
  ['Health', 1500, 17, 'Dental checkup'],
  ['Travel', 860, 20, 'Metro and auto'],
  ['Food', 540, 23, 'Coffee and snacks'],
  ['Gifts', 2200, 26, 'Birthday present'],
  ['Utilities', 1350, 35, 'Water bill'],
  ['Shopping', 2400, 62, 'Winter jacket'],
  ['Travel', 3200, 79, 'Weekend train tickets'],
].map(([category, amount, d, note], i) => ({
  _id: `e${i}`,
  type: 'expense',
  icon: null,
  category,
  amount,
  date: iso(d),
  note,
}))

const incomes = [
  ['Salary', 85000, 3, 'Monthly salary'],
  ['Investments', 6400, 14, 'Dividend payout'],
  ['Freelance', 18000, 25, 'Website project'],
  ['Salary', 85000, 33, 'Monthly salary'],
  ['Bonus', 12000, 48, 'Quarterly bonus'],
  ['Interest', 850, 67, 'Savings interest'],
].map(([source, amount, d, note], i) => ({
  _id: `i${i}`,
  type: 'income',
  icon: null,
  source,
  amount,
  date: iso(d),
  note,
}))

// Trips and groups: income/expense rows point at them with groupId.
const groups = [
  {
    id: 'g1',
    name: 'Goa trip',
    kind: 'trip',
    icon: null,
    color: 'cyan',
    startDate: iso(11).slice(0, 10),
    endDate: iso(6).slice(0, 10),
    createdAt: iso(14),
  },
  {
    id: 'g2',
    name: 'Flat 4B',
    kind: 'group',
    icon: '🏠',
    color: 'violet',
    startDate: null,
    endDate: null,
    createdAt: iso(60),
  },
  {
    id: 'g3',
    name: "Asha's wedding",
    kind: 'group',
    icon: '💍',
    color: 'rose',
    startDate: null,
    endDate: null,
    createdAt: iso(45),
  },
]
;[
  ['expense', 'Stay', 9000, 9, 'g1'],
  ['expense', 'Food', 2400, 8, 'g1'],
  ['expense', 'Fuel', 1800, 10, 'g1'],
  ['income', 'Refund', 1500, 7, 'g1'],
  ['expense', 'Rent', 12000, 15, 'g2'],
  ['expense', 'Groceries', 1800, 3, 'g2'],
  ['expense', 'Gifts', 5000, 40, 'g3'],
].forEach(([type, name, amount, d, groupId], i) => {
  const list = type === 'income' ? incomes : expenses
  list.push({
    _id: `t${i}`,
    type,
    icon: null,
    [type === 'income' ? 'source' : 'category']: name,
    amount,
    date: iso(d),
    groupId,
  })
})

// In-memory categories. Like the real API, the list is completed from the names in
// use (plus a starter set the first time) whenever it is read.
const categories = []
const STARTER = {
  expense: [
    ['Food', 'orange', '🍔'],
    ['Groceries', 'green', '🛒'],
    ['Rent', 'violet', '🏠'],
    ['Travel', 'cyan', '🚗'],
  ],
  income: [
    ['Salary', 'green', '💼'],
    ['Freelance', 'blue', '💻'],
  ],
}
const lists = () => ({ expense: expenses, income: incomes })
const labelOf = { expense: 'category', income: 'source' }
const syncCategories = () => {
  for (const type of ['expense', 'income']) {
    const have = (n) =>
      categories.some(
        (c) => c.type === type && c.name.toLowerCase() === n.toLowerCase()
      )
    if (!categories.some((c) => c.type === type))
      STARTER[type].forEach(([name, color, icon]) =>
        categories.push({ id: `c${seq++}`, type, name, color, icon })
      )
    lists()[type].forEach((t) => {
      const name = t[labelOf[type]]
      if (name && !have(name))
        categories.push({
          id: `c${seq++}`,
          type,
          name,
          color: null,
          icon: null,
        })
    })
  }
}
const countOf = (c) =>
  lists()[c.type].filter(
    (t) => String(t[labelOf[c.type]]).toLowerCase() === c.name.toLowerCase()
  ).length
const publicCategory = (c) => ({ ...c, count: countOf(c) })
const relabel = (c, name) =>
  lists()[c.type].forEach((t) => {
    if (String(t[labelOf[c.type]]).toLowerCase() === c.name.toLowerCase())
      t[labelOf[c.type]] = name
  })

// In-memory budgets (monthly category limits).
const budgets = [
  { id: 'b1', category: 'Groceries', limit: 6000 },
  { id: 'b2', category: 'Food', limit: 1500 },
  { id: 'b3', category: 'Entertainment', limit: 3000 },
]

// In-memory savings goals.
const goals = [
  { id: 'g1', name: 'Goa trip', target: 30000, saved: 12500, deadline: null },
]

// In-memory accounts (net worth = owned - owed).
const LIABILITY = ['credit', 'loan']
const accounts = [
  { id: 'a1', name: 'HDFC savings', kind: 'bank', balance: 85000 },
  { id: 'a2', name: 'Credit card', kind: 'credit', balance: 12000 },
]
const accountList = () => {
  const items = accounts.map((a) => ({
    ...a,
    liability: LIABILITY.includes(a.kind),
  }))
  const sum = (liab) =>
    items.filter((a) => a.liability === liab).reduce((s, a) => s + a.balance, 0)
  return {
    items,
    assets: sum(false),
    liabilities: sum(true),
    netWorth: sum(false) - sum(true),
  }
}

// Simple mode's period budget (the real API computes this in the user's zone).
let allowanceRow = null
const allowanceView = () => {
  if (!allowanceRow) return { configured: false }
  const { amount, startDate, endDate } = allowanceRow
  const today = new Date().toISOString().slice(0, 10)
  const span = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5)
  const totalDays = span(startDate, endDate) + 1
  const state =
    today < startDate ? 'upcoming' : today > endDate ? 'ended' : 'active'
  const daysLeft =
    state === 'ended'
      ? 0
      : state === 'upcoming'
        ? totalDays
        : span(today, endDate) + 1
  const inPeriod = expenses.filter(
    (t) => dayKey(t.date) >= startDate && dayKey(t.date) <= endDate
  )
  const spent = sum(inPeriod)
  const before = sum(inPeriod.filter((t) => dayKey(t.date) < today))
  const todaySpent = sum(inPeriod.filter((t) => dayKey(t.date) === today))
  const todayLimit = daysLeft ? Math.floor((amount - before) / daysLeft) : 0
  return {
    configured: true,
    state,
    budget: amount,
    startDate,
    endDate,
    totalDays,
    daysLeft,
    spent,
    left: amount - spent,
    todayLimit,
    todaySpent,
    todayLeft: todayLimit - todaySpent,
  }
}

// In-memory recurring rules. The mock only lists/edits them; it doesn't create
// transactions when they come due (the real API does that on read).
const nextMonthFirst = () => {
  const n = new Date()
  return new Date(
    Date.UTC(n.getUTCFullYear(), n.getUTCMonth() + 1, 1)
  ).toISOString()
}
const recurring = [
  {
    id: 'r1',
    type: 'expense',
    name: 'Rent',
    icon: null,
    amount: 18000,
    frequency: 'monthly',
    nextRunAt: nextMonthFirst(),
    endDate: null,
    active: true,
  },
  {
    id: 'r4',
    type: 'expense',
    name: 'Internet',
    icon: null,
    amount: 899,
    frequency: 'monthly',
    nextRunAt: inDays(2),
    endDate: null,
    active: true,
  },
  {
    id: 'r5',
    type: 'expense',
    name: 'Yoga class',
    icon: null,
    amount: 350,
    frequency: 'weekly',
    nextRunAt: inDays(1),
    endDate: null,
    active: true,
  },
  {
    id: 'r6',
    type: 'income',
    name: 'Tutoring',
    icon: null,
    amount: 2500,
    frequency: 'weekly',
    nextRunAt: inDays(4),
    endDate: null,
    active: true,
  },
  {
    id: 'r7',
    type: 'expense',
    name: 'Insurance',
    icon: null,
    amount: 12000,
    frequency: 'yearly',
    nextRunAt: inDays(24),
    endDate: inDays(120),
    active: true,
  },
  {
    id: 'r8',
    type: 'expense',
    name: 'Fresh milk',
    icon: null,
    amount: 65,
    frequency: 'daily',
    nextRunAt: inDays(1),
    endDate: null,
    active: true,
  },
  {
    id: 'r2',
    type: 'income',
    name: 'Salary',
    icon: null,
    amount: 85000,
    frequency: 'monthly',
    nextRunAt: nextMonthFirst(),
    endDate: null,
    active: true,
  },
  {
    id: 'r3',
    type: 'expense',
    name: 'Streaming',
    icon: null,
    amount: 649,
    frequency: 'monthly',
    nextRunAt: nextMonthFirst(),
    endDate: null,
    active: false,
  },
]

const user = {
  _id: 'u1',
  fullName: 'Demo User',
  email: 'demo@budgee.local',
  profileImageUrl: null,
}
const sum = (a) => a.reduce((t, x) => t + x.amount, 0)
const byDate = (a, b) => (a.date < b.date ? 1 : -1)
const dayKey = (d) => new Date(d).toISOString().slice(0, 10)

const overview = (list, days, from, to) => {
  const cutoff = Date.now() - days * DAY
  const totals = {}
  list
    .filter((t) =>
      from
        ? new Date(t.date) >= new Date(from) &&
          new Date(t.date) <= new Date(`${to}T23:59:59.999Z`)
        : new Date(t.date) >= cutoff
    )
    .forEach((t) => {
      totals[dayKey(t.date)] = (totals[dayKey(t.date)] || 0) + t.amount
    })
  return Object.entries(totals)
    .map(([date, amount]) => ({ date, amount }))
    .sort((a, b) => (a.date < b.date ? -1 : 1))
}

// Mirrors the real API: totals + chart-ready aggregates over the last 30 days,
// plus only the 10 latest rows for display.
const windowBlock = (list, nameField, tz) => {
  const rows = list.filter((t) => new Date(t.date) >= Date.now() - 30 * DAY)
  const dayOf = (iso) => {
    try {
      return new Date(iso).toLocaleDateString('en-CA', { timeZone: tz })
    } catch {
      return dayKey(iso)
    }
  }
  const daily = {}
  const groups = {}
  rows.forEach((t) => {
    daily[dayOf(t.date)] = (daily[dayOf(t.date)] || 0) + t.amount
    const g = (groups[t[nameField]] ||= {
      name: t[nameField],
      icon: t.icon,
      amount: 0,
    })
    g.amount += t.amount
  })
  return {
    total: sum(rows),
    transactions: [...rows].sort(byDate).slice(0, 10),
    daily: Object.entries(daily)
      .map(([date, amount]) => ({ date, amount }))
      .sort((a, b) => (a.date < b.date ? -1 : 1)),
    breakdown: Object.values(groups)
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 8),
  }
}

const collection = (name, list, label) => ({
  [`GET /api/v1/${name}/get`]: ({ query }) => {
    const page = Math.max(1, Number(query.get('page')) || 1)
    const limit = Math.max(1, Number(query.get('limit')) || 20)
    // Same filters/sorts as the real API: q (name), min/max (rupees), from/to, sort.
    const q = (query.get('q') || '').trim().toLowerCase()
    const min = query.get('min') === null ? null : Number(query.get('min'))
    const max = query.get('max') === null ? null : Number(query.get('max'))
    const from = query.get('from') ? new Date(query.get('from')) : null
    const to = query.get('to')
      ? new Date(`${query.get('to')}T23:59:59.999Z`)
      : null
    const matches = list.filter(
      (t) =>
        (!q ||
          String(t[label]).toLowerCase().includes(q) ||
          String(t.note || '')
            .toLowerCase()
            .includes(q)) &&
        (!query.get('category') ||
          String(t[label]).toLowerCase() ===
            query.get('category').toLowerCase()) &&
        (min === null || t.amount >= min) &&
        (max === null || t.amount <= max) &&
        (!query.get('groupId') || t.groupId === query.get('groupId')) &&
        (!from || new Date(t.date) >= from) &&
        (!to || new Date(t.date) <= to)
    )
    const sorts = {
      newest: byDate,
      oldest: (a, b) => -byDate(a, b),
      highest: (a, b) => b.amount - a.amount,
      lowest: (a, b) => a.amount - b.amount,
    }
    const sorted = [...matches].sort(sorts[query.get('sort')] || byDate)
    return {
      data: sorted.slice((page - 1) * limit, page * limit),
      pagination: {
        page,
        pages: Math.max(1, Math.ceil(sorted.length / limit)),
        total: sorted.length,
      },
      summary: { totalAmount: sum(matches) },
    }
  },
  [`GET /api/v1/${name}/overview`]: ({ query }) =>
    overview(
      list,
      Number(query.get('days')) || 30,
      query.get('from'),
      query.get('to')
    ),
  [`POST /api/v1/${name}/add`]: ({ body }) => {
    const item = {
      _id: `n${seq++}`,
      type: name,
      icon: body.icon || null,
      note: body.note || undefined,
      [label]: body[label],
      amount: Number(body.amount),
      date: new Date(body.date).toISOString(),
      ...(body.groupId && { groupId: body.groupId }),
    }
    list.push(item)
    return item
  },
  [`GET /api/v1/${name}/downloadexcel`]: () => ({
    __csv: [
      'date,name,amount',
      ...list.map((t) => `${dayKey(t.date)},${t[label]},${t.amount}`),
    ].join('\n'),
  }),
})

const groupStats = (g) => {
  const inc = incomes.filter((t) => t.groupId === g.id)
  const exp = expenses.filter((t) => t.groupId === g.id)
  const all = [...inc, ...exp].sort(byDate)
  return {
    ...g,
    income: sum(inc),
    expense: sum(exp),
    net: sum(inc) - sum(exp),
    count: all.length,
    lastActivity: all[0]?.date ?? null,
  }
}
const recentGroups = () =>
  groups
    .map(groupStats)
    .sort((a, b) =>
      (b.lastActivity ?? b.createdAt).localeCompare(
        a.lastActivity ?? a.createdAt
      )
    )
const breakdownOf = (list, label) => {
  const by = {}
  list.forEach((t) => {
    const b = (by[t[label]] ||= {
      name: t[label],
      icon: null,
      amount: 0,
      count: 0,
    })
    b.amount += t.amount
    b.count += 1
  })
  return Object.values(by)
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 8)
}
const groupDetail = (g) => {
  const s = groupStats(g)
  return {
    ...s,
    expenseByCategory: breakdownOf(
      expenses.filter((t) => t.groupId === g.id),
      'category'
    ),
    incomeBySource: breakdownOf(
      incomes.filter((t) => t.groupId === g.id),
      'source'
    ),
  }
}

// Month totals from the rows themselves (UTC months; the real API uses the user's zone).
const monthKey = (iso) => iso.slice(0, 7)
const lastMonthKeys = (n) =>
  Array.from({ length: n }, (_, i) => {
    const d = new Date()
    d.setUTCDate(1)
    d.setUTCMonth(d.getUTCMonth() - i)
    return d.toISOString().slice(0, 7)
  })
const routes = {
  'POST /api/v1/auth/dev-login': () => ({
    id: user._id,
    user,
    token: 'mock-token',
  }),
  'POST /api/v1/auth/login': () => ({
    id: user._id,
    user,
    token: 'mock-token',
  }),
  'POST /api/v1/auth/register': () => ({
    id: user._id,
    user,
    token: 'mock-token',
  }),
  'POST /api/v1/auth/refresh': () => ({ token: 'mock-token' }),
  'POST /api/v1/auth/logout': () => ({ message: 'ok' }),
  'POST /api/v1/auth/close-account': () => ({ message: 'ok' }),
  'GET /api/v1/auth/getUser': () => user,
  'PATCH /api/v1/auth/profile': ({ body }) => {
    if (body.fullName) user.fullName = String(body.fullName).trim()
    if (body.profileImageUrl === null) user.profileImageUrl = null
    return user
  },
  'POST /api/v1/auth/change-password': ({ body }) => {
    if (body.currentPassword !== 'password123')
      return { __status: 400, message: 'Your current password is incorrect' }
    return { id: user._id, user, token: 'mock-token' }
  },
  // The real API stores the photo on ImageKit; locally just hand back a placeholder.
  // The real API parses the file; locally answer with a fixed summary.
  'POST /api/v1/import': ({ query }) => ({
    committed: query.get('mode') === 'commit',
    imported: query.get('mode') === 'commit' ? 3 : 0,
    toImport: 3,
    duplicates: 1,
    skippedCount: 0,
    skipped: [],
    income: { count: 1, total: 50000 },
    expense: { count: 2, total: 1450 },
    range: { from: '2024-04-04', to: '2024-04-06' },
    newCategories: ['Ferry'],
    columns: {},
    batchId: '00000000-0000-4000-8000-000000000000',
    rows:
      query.get('mode') === 'commit'
        ? undefined
        : [
            {
              type: 'expense',
              name: 'Ferry',
              amount: 1250,
              date: '2024-04-04',
              note: '',
            },
            {
              type: 'expense',
              name: 'Tea',
              amount: 200,
              date: '2024-04-05',
              note: '',
            },
            {
              type: 'income',
              name: 'Salary',
              amount: 50000,
              date: '2024-04-06',
              note: '',
            },
          ],
  }),
  'POST /api/v1/auth/upload-image': () => {
    user.profileImageUrl = 'https://placehold.co/160x160/png'
    return { imageUrl: user.profileImageUrl }
  },
  'GET /api/v1/dashboard': ({ query }) => {
    const tz = query.get('tz') || 'UTC'
    return {
      totalBalance: sum(incomes) - sum(expenses),
      totalIncome: sum(incomes),
      totalExpense: sum(expenses),
      recentTransactions: [...incomes, ...expenses].sort(byDate).slice(0, 8),
      last30DaysExpenses: windowBlock(expenses, 'category', tz),
      last30DaysIncome: windowBlock(incomes, 'source', tz),
      months: lastMonthKeys(2).map((month) => {
        const inc = incomes.filter((t) => monthKey(t.date) === month)
        const exp = expenses.filter((t) => monthKey(t.date) === month)
        return {
          month,
          income: sum(inc),
          expense: sum(exp),
          net: sum(inc) - sum(exp),
          count: inc.length + exp.length,
        }
      }),
      groups: recentGroups().slice(0, 3),
    }
  },
  'GET /api/v1/group': () => ({ items: recentGroups() }),
  'POST /api/v1/group': ({ body }) => {
    const name = String(body.name || '').trim()
    if (groups.some((g) => g.name.toLowerCase() === name.toLowerCase()))
      return {
        __status: 409,
        message: `"${name}" already exists. Pick another name`,
      }
    const g = {
      id: `g${seq++}`,
      name,
      kind: body.kind || 'trip',
      icon: body.icon ?? null,
      color: body.color ?? null,
      startDate: body.startDate ?? null,
      endDate: body.endDate ?? null,
      createdAt: new Date().toISOString(),
    }
    groups.push(g)
    return groupDetail(g)
  },
  // Income and expenses together, like GET /transaction/get on the real API.
  'GET /api/v1/transaction/get': (ctx) => {
    // Only the two known kinds: the query value never picks a handler by name.
    const type = ctx.query.get('type')
    const kinds =
      type === 'income' || type === 'expense' ? [type] : ['expense', 'income']
    const tagged = kinds.flatMap((k) => {
      const label = k === 'income' ? 'source' : 'category'
      const ownQuery = new URLSearchParams(ctx.query)
      ownQuery.set('page', '1')
      ownQuery.set('limit', '100000')
      const part = routes[`GET /api/v1/${k}/get`]({ query: ownQuery })
      return part.data.map((t) => ({ ...t, type: k, name: t[label] }))
    })
    const sorts = {
      newest: byDate,
      oldest: (a, b) => -byDate(a, b),
      highest: (a, b) => b.amount - a.amount,
      lowest: (a, b) => a.amount - b.amount,
    }
    tagged.sort(sorts[ctx.query.get('sort')] || byDate)
    const page = Math.max(1, Number(ctx.query.get('page')) || 1)
    const limit = Math.max(1, Number(ctx.query.get('limit')) || 20)
    const total = (k) => sum(tagged.filter((t) => t.type === k))
    const income = total('income')
    const expense = total('expense')
    // The mock's cursor is just an offset (the real API uses a keyset cursor).
    const cursor = ctx.query.get('cursor')
    const start = cursor ? Number(cursor) || 0 : (page - 1) * limit
    return {
      data: tagged.slice(start, start + limit),
      nextCursor: start + limit < tagged.length ? String(start + limit) : null,
      pagination: {
        page,
        pages: Math.max(1, Math.ceil(tagged.length / limit)),
        total: tagged.length,
      },
      summary: {
        income,
        expense,
        net: income - expense,
        totalAmount:
          type === 'income'
            ? income
            : type === 'expense'
              ? expense
              : income - expense,
      },
    }
  },
  'GET /api/v1/transaction/overview': ({ query }) => {
    const args = [
      Number(query.get('days')) || 30,
      query.get('from'),
      query.get('to'),
    ]
    const days = new Map()
    for (const [k, list] of [
      ['income', incomes],
      ['expense', expenses],
    ]) {
      for (const r of overview(list, ...args)) {
        const d = days.get(r.date) ?? { date: r.date, income: 0, expense: 0 }
        d[k] = r.amount
        days.set(r.date, d)
      }
    }
    return [...days.values()].sort((a, b) => (a.date < b.date ? -1 : 1))
  },
  ...collection('income', incomes, 'source'),
  ...collection('expense', expenses, 'category'),
  'GET /api/v1/category': ({ query }) => {
    syncCategories()
    const type = query.get('type')
    return {
      items: categories
        .filter((c) => !type || c.type === type)
        .sort((a, b) => a.name.localeCompare(b.name))
        .map(publicCategory),
    }
  },
  'POST /api/v1/category': ({ body }) => {
    const name = String(body.name || '').trim()
    syncCategories()
    if (
      categories.some(
        (c) =>
          c.type === body.type && c.name.toLowerCase() === name.toLowerCase()
      )
    )
      return {
        __status: 409,
        message: `A category named "${name}" already exists`,
      }
    const item = {
      id: `c${seq++}`,
      type: body.type,
      name,
      color: body.color ?? null,
      icon: body.icon ?? null,
    }
    categories.push(item)
    return publicCategory(item)
  },
  'GET /api/v1/recurring': () => ({
    created: 0,
    items: [...recurring].sort(
      (a, b) =>
        Number(b.active) - Number(a.active) ||
        a.nextRunAt.localeCompare(b.nextRunAt)
    ),
  }),
  'POST /api/v1/recurring': ({ body }) => {
    const item = {
      id: `r${seq++}`,
      type: body.type,
      name: body.name,
      icon: body.icon || null,
      amount: Number(body.amount),
      frequency: body.frequency,
      nextRunAt: new Date(`${body.startDate}T00:00:00Z`).toISOString(),
      endDate: body.endDate
        ? new Date(`${body.endDate}T00:00:00Z`).toISOString()
        : null,
      active: true,
    }
    recurring.push(item)
    return { created: 0, item }
  },
  'GET /api/v1/budget': ({ query }) => {
    const tz = query.get('tz') || 'UTC'
    const monthOf = (iso) => {
      try {
        return new Date(iso)
          .toLocaleDateString('en-CA', { timeZone: tz })
          .slice(0, 7)
      } catch {
        return dayKey(iso).slice(0, 7)
      }
    }
    const month = monthOf(new Date().toISOString())
    return {
      month,
      budgets: budgets.map((b) => ({
        id: b.id,
        category: b.category,
        limit: b.limit,
        spent: sum(
          expenses.filter(
            (t) =>
              monthOf(t.date) === month &&
              t.category.toLowerCase() === b.category.toLowerCase()
          )
        ),
      })),
    }
  },
  'POST /api/v1/transaction/bulk': ({ body }) => {
    let count = 0
    for (const { id, type } of body.items ?? []) {
      const list = type === 'income' ? incomes : expenses
      const i = list.findIndex((t) => t._id === id)
      if (i < 0) continue
      if (body.action === 'delete') list.splice(i, 1)
      else list[i][labelOf[type]] = body.category
      count++
    }
    return { count }
  },
  'GET /api/v1/allowance': () => allowanceView(),
  'PUT /api/v1/allowance': ({ body }) => {
    if (!(Number(body.amount) > 0) || !body.startDate || !body.endDate)
      return { __status: 400, message: 'Enter the budget' }
    allowanceRow = {
      amount: Number(body.amount),
      startDate: body.startDate,
      endDate: body.endDate,
    }
    return allowanceView()
  },
  'DELETE /api/v1/allowance': () => {
    allowanceRow = null
    return { message: 'Budget removed' }
  },
  'GET /api/v1/account': () => accountList(),
  // A series that dips below zero, so the net-worth chart's negative range can be seen.
  'GET /api/v1/account/history': ({ query }) => {
    const days = Math.min(Number(query.get('days')) || 90, 90)
    const now = Date.now()
    const net = accountList().netWorth
    return {
      items: Array.from({ length: days }, (_, i) => ({
        date: new Date(now - (days - 1 - i) * 864e5).toISOString().slice(0, 10),
        netWorth: Math.round(
          net - 100000 + (i / (days - 1)) * 100000 + Math.sin(i / 5) * 9000
        ),
      })),
    }
  },
  'POST /api/v1/account': ({ body }) => {
    const a = {
      id: `a${seq++}`,
      name: String(body.name || '').trim(),
      kind: body.kind,
      balance: Number(body.balance),
    }
    accounts.push(a)
    return a
  },
  'GET /api/v1/goal': () => ({ items: goals }),
  'POST /api/v1/goal': ({ body }) => {
    const g = {
      id: `g${seq++}`,
      name: String(body.name || '').trim(),
      target: Number(body.target),
      saved: 0,
      deadline: body.deadline ?? null,
    }
    goals.push(g)
    return g
  },
  'PUT /api/v1/budget': ({ body }) => {
    const category = String(body.category || '').trim()
    const limit = Number(body.limit)
    const found = budgets.find(
      (b) => b.category.toLowerCase() === category.toLowerCase()
    )
    if (found) found.limit = limit
    else budgets.push({ id: `b${seq++}`, category, limit })
    return { ok: true }
  },
}

// PUT/DELETE /api/v1/{income|expense}/:id
const mutate = (method, url, body) => {
  const rm = url.match(/^\/api\/v1\/recurring\/([^/]+)$/)
  if (rm) {
    const i = recurring.findIndex((r) => r.id === rm[1])
    if (i < 0) return { status: 404, data: { message: 'Not found' } }
    if (method === 'DELETE') recurring.splice(i, 1)
    else {
      const { amount, endDate, ...rest } = body
      Object.assign(recurring[i], rest)
      if (amount !== undefined) recurring[i].amount = Number(amount)
      if (endDate !== undefined)
        recurring[i].endDate = endDate
          ? new Date(`${endDate}T00:00:00Z`).toISOString()
          : null
    }
    return { status: 200, data: { created: 0, item: recurring[i] ?? null } }
  }
  const cm = url.match(/^\/api\/v1\/category\/([^/]+)(\/merge)?$/)
  if (cm) {
    const c = categories.find((x) => x.id === cm[1])
    if (!c)
      return {
        status: 404,
        data: { message: "We couldn't find that category" },
      }
    if (cm[2]) {
      const into = categories.find(
        (x) => x.id === body.into && x.type === c.type
      )
      if (!into)
        return {
          status: 404,
          data: { message: "We couldn't find that category" },
        }
      relabel(c, into.name)
      categories.splice(categories.indexOf(c), 1)
      return { status: 200, data: { message: 'Categories merged' } }
    }
    if (method === 'DELETE') {
      if (countOf(c) > 0)
        return {
          status: 409,
          data: {
            message:
              'These transactions use this category. Merge it into another one instead.',
          },
        }
      categories.splice(categories.indexOf(c), 1)
      return { status: 200, data: { message: 'ok' } }
    }
    if (body.name && body.name !== c.name) {
      relabel(c, body.name)
      c.name = body.name
    }
    if (body.color !== undefined) c.color = body.color
    if (body.icon !== undefined) c.icon = body.icon
    return { status: 200, data: publicCategory(c) }
  }
  if (method === 'DELETE' && url.startsWith('/api/v1/import/')) {
    return { status: 200, data: { message: 'Removed 3 imported transactions' } }
  }
  const accM = url.match(/^\/api\/v1\/account\/([^/]+)$/)
  if (accM) {
    const a = accounts.find((x) => x.id === accM[1])
    if (!a)
      return { status: 404, data: { message: "We couldn't find that account" } }
    if (method === 'DELETE') {
      accounts.splice(accounts.indexOf(a), 1)
      return { status: 200, data: { message: 'ok' } }
    }
    if (body.name !== undefined) a.name = String(body.name).trim()
    if (body.kind !== undefined) a.kind = body.kind
    if (body.balance !== undefined) a.balance = Number(body.balance)
    return { status: 200, data: a }
  }
  const goalM = url.match(/^\/api\/v1\/goal\/([^/]+)(\/move)?$/)
  if (goalM) {
    const g = goals.find((x) => x.id === goalM[1])
    if (!g)
      return { status: 404, data: { message: "We couldn't find that goal" } }
    if (method === 'DELETE') {
      goals.splice(goals.indexOf(g), 1)
      return { status: 200, data: { message: 'ok' } }
    }
    if (goalM[2]) {
      const amount = Number(body.amount)
      const next = g.saved + (body.action === 'withdraw' ? -amount : amount)
      if (next < 0)
        return {
          status: 400,
          data: { message: "You can't take out more than you've saved" },
        }
      g.saved = next
      return { status: 200, data: g }
    }
    if (body.name !== undefined) g.name = String(body.name).trim()
    if (body.target !== undefined) g.target = Number(body.target)
    if (body.deadline !== undefined) g.deadline = body.deadline
    return { status: 200, data: g }
  }
  const bm = url.match(/^\/api\/v1\/budget\/([^/]+)$/)
  if (bm && method === 'DELETE') {
    const i = budgets.findIndex((b) => b.id === bm[1])
    if (i < 0) return { status: 404, data: { message: 'Not found' } }
    budgets.splice(i, 1)
    return { status: 200, data: { message: 'ok' } }
  }
  const gm = url.match(/^\/api\/v1\/group\/([^/]+)$/)
  if (gm) {
    const g = groups.find((x) => x.id === gm[1])
    if (!g)
      return {
        status: 404,
        data: { message: "We couldn't find that trip or group" },
      }
    if (method === 'DELETE') {
      groups.splice(groups.indexOf(g), 1)
      ;[...incomes, ...expenses].forEach((t) => {
        if (t.groupId === g.id) delete t.groupId
      })
      return {
        status: 200,
        data: { message: 'Deleted. Its transactions were kept' },
      }
    }
    if (method === 'PATCH') Object.assign(g, body)
    return { status: 200, data: groupDetail(g) }
  }
  const m = url.match(/^\/api\/v1\/(income|expense)\/([^/]+)$/)
  if (!m) return undefined
  const list = m[1] === 'income' ? incomes : expenses
  const i = list.findIndex((t) => t._id === m[2])
  if (i < 0) return { status: 404, data: { message: 'Not found' } }
  if (method === 'DELETE') list.splice(i, 1)
  else {
    Object.assign(list[i], body, {
      amount: Number(body.amount),
      date: new Date(body.date).toISOString(),
    })
    if (body.groupId === null) delete list[i].groupId
  }
  return { status: 200, data: { message: 'ok' } }
}

export const startMockServer = (port = 8787) =>
  new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const origin = req.headers.origin
      if (
        origin &&
        /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)
      ) {
        res.setHeader('Access-Control-Allow-Origin', origin)
        res.setHeader('Vary', 'Origin')
      }
      res.setHeader('Access-Control-Allow-Credentials', 'true')
      res.setHeader(
        'Access-Control-Allow-Headers',
        'Content-Type, Authorization'
      )
      res.setHeader(
        'Access-Control-Allow-Methods',
        'GET,POST,PUT,PATCH,DELETE,OPTIONS'
      )
      if (req.method === 'OPTIONS') return res.writeHead(204).end()

      let raw = ''
      req.on('data', (c) => (raw += c))
      req.on('end', () => {
        const u = new URL(req.url, 'http://localhost')
        let body = {}
        try {
          body = raw ? JSON.parse(raw) : {}
        } catch {
          /* ignore */
        }
        // Mimic the real API's httpOnly refresh cookie so session restore works.
        const COOKIE = 'refreshToken=mock-refresh'
        const signedIn = (req.headers.cookie || '').includes(COOKIE)
        const path = `${req.method} ${u.pathname}`
        if (
          [
            'POST /api/v1/auth/login',
            'POST /api/v1/auth/register',
            'POST /api/v1/auth/dev-login',
          ].includes(path)
        ) {
          res.setHeader(
            'Set-Cookie',
            `${COOKIE}; HttpOnly; Path=/api/v1/auth; SameSite=Lax; Max-Age=604800`
          )
        }
        if (path === 'POST /api/v1/auth/logout') {
          res.setHeader(
            'Set-Cookie',
            'refreshToken=; HttpOnly; Path=/api/v1/auth; Max-Age=0'
          )
        }
        if (path === 'POST /api/v1/auth/refresh' && !signedIn) {
          res.setHeader('Content-Type', 'application/json')
          return res.writeHead(401).end(
            JSON.stringify({
              message: 'Your session has expired. Please sign in again',
            })
          )
        }
        const handler = Object.hasOwn(routes, path) ? routes[path] : undefined
        let result
        if (handler) {
          const data = handler({ query: u.searchParams, body })
          // A handler can answer with an error: { __status, message }.
          result = data?.__status
            ? { status: data.__status, data: { message: data.message } }
            : { status: 200, data }
        } else {
          result = mutate(req.method, u.pathname, body)
        }
        if (result?.data?.__csv !== undefined) {
          return res
            .writeHead(200, {
              'Content-Type': 'text/csv',
              'Content-Disposition': 'attachment',
            })
            .end(result.data.__csv)
        }
        res.setHeader('Content-Type', 'application/json')
        res.writeHead(result?.status || 404).end(
          JSON.stringify(
            result?.data ?? {
              message: "We couldn't find what you were looking for",
            }
          )
        )
      })
    })
    // If the port is taken (e.g. a previous run), try the next one.
    server.on('error', (e) => {
      if (e.code === 'EADDRINUSE') server.listen(++port)
      else throw e
    })
    server.on('listening', () => resolve({ server, port }))
    server.listen(port)
  })
