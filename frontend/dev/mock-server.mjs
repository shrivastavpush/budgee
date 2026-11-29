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

const user = {
  _id: 'u1',
  fullName: 'Demo User',
  email: 'demo@budgee.local',
  profileImageUrl: null,
}
const sum = (a) => a.reduce((t, x) => t + x.amount, 0)
const byDate = (a, b) => (a.date < b.date ? 1 : -1)
const dayKey = (d) => new Date(d).toISOString().slice(0, 10)

const overview = (list, days) => {
  const cutoff = Date.now() - days * DAY
  const totals = {}
  list
    .filter((t) => new Date(t.date) >= cutoff)
    .forEach((t) => {
      totals[dayKey(t.date)] = (totals[dayKey(t.date)] || 0) + t.amount
    })
  return Object.entries(totals)
    .map(([date, amount]) => ({ date, amount }))
    .sort((a, b) => (a.date < b.date ? -1 : 1))
}

const collection = (name, list, label) => ({
  [`GET /api/v1/${name}/get`]: ({ query }) => {
    const page = Math.max(1, Number(query.get('page')) || 1)
    const limit = Math.max(1, Number(query.get('limit')) || 20)
    const sorted = [...list].sort(byDate)
    return {
      data: sorted.slice((page - 1) * limit, page * limit),
      pagination: {
        page,
        pages: Math.max(1, Math.ceil(sorted.length / limit)),
        total: sorted.length,
      },
    }
  },
  [`GET /api/v1/${name}/overview`]: ({ query }) =>
    overview(list, Number(query.get('days')) || 30),
  [`POST /api/v1/${name}/add`]: ({ body }) => {
    const item = {
      _id: `n${seq++}`,
      type: name,
      icon: body.icon || null,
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
  'GET /api/v1/auth/getUser': () => user,
  'GET /api/v1/dashboard': () => ({
    totalBalance: sum(incomes) - sum(expenses),
    totalIncome: sum(incomes),
    totalExpense: sum(expenses),
    recentTransactions: [...incomes, ...expenses].sort(byDate).slice(0, 8),
    last30DaysExpenses: {
      total: sum(expenses),
      transactions: expenses
        .filter((t) => new Date(t.date) >= Date.now() - 30 * DAY)
        .sort(byDate),
    },
    last30DaysIncome: {
      total: sum(incomes),
      transactions: incomes
        .filter((t) => new Date(t.date) >= Date.now() - 30 * DAY)
        .sort(byDate),
    },
  }),
  ...collection('income', incomes, 'source'),
  ...collection('expense', expenses, 'category'),
}

// PUT/DELETE /api/v1/{income|expense}/:id
const mutate = (method, url, body) => {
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
        const handler = routes[`${req.method} ${u.pathname}`]
        const result = handler
          ? { status: 200, data: handler({ query: u.searchParams, body }) }
          : mutate(req.method, u.pathname, body)
        if (result?.data?.__csv !== undefined) {
          return res
            .writeHead(200, {
              'Content-Type': 'text/csv',
              'Content-Disposition': 'attachment',
            })
            .end(result.data.__csv)
        }
        res.setHeader('Content-Type', 'application/json')
        res
          .writeHead(result?.status || 404)
          .end(JSON.stringify(result?.data ?? { message: 'Route not found' }))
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
