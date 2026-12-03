// Dependency-free in-memory API for running the UI without MongoDB.
// Start with `npm run dev:mock`. Data resets whenever the process restarts.
import http from 'node:http'

const DAY = 864e5
const iso = (n) => new Date(Date.now() - n * DAY).toISOString()
let seq = 100

const expenses = [
  ['Rent', 18000, 28],
  ['Groceries', 2450, 1],
  ['Food', 640, 2],
  ['Travel', 1200, 4],
  ['Bills', 2100, 6],
  ['Entertainment', 799, 8],
  ['Groceries', 3100, 11],
  ['Food', 920, 13],
  ['Health', 1500, 17],
  ['Travel', 860, 20],
  ['Food', 540, 23],
  ['Gifts', 2200, 26],
].map(([category, amount, d], i) => ({
  _id: `e${i}`,
  type: 'expense',
  icon: null,
  category,
  amount,
  date: iso(d),
}))

const incomes = [
  ['Salary', 85000, 3],
  ['Investments', 6400, 14],
  ['Freelance', 18000, 25],
  ['Salary', 85000, 33],
  ['Bonus', 12000, 48],
].map(([source, amount, d], i) => ({
  _id: `i${i}`,
  type: 'income',
  icon: null,
  source,
  amount,
  date: iso(d),
}))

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
    }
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
  const bm = url.match(/^\/api\/v1\/budget\/([^/]+)$/)
  if (bm && method === 'DELETE') {
    const i = budgets.findIndex((b) => b.id === bm[1])
    if (i < 0) return { status: 404, data: { message: 'Not found' } }
    budgets.splice(i, 1)
    return { status: 200, data: { message: 'ok' } }
  }
  const m = url.match(/^\/api\/v1\/(income|expense)\/([^/]+)$/)
  if (!m) return undefined
  const list = m[1] === 'income' ? incomes : expenses
  const i = list.findIndex((t) => t._id === m[2])
  if (i < 0) return { status: 404, data: { message: 'Not found' } }
  if (method === 'DELETE') list.splice(i, 1)
  else
    Object.assign(list[i], body, {
      amount: Number(body.amount),
      date: new Date(body.date).toISOString(),
    })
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
        const handler = routes[path]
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
