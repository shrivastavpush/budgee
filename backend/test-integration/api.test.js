// End-to-end checks against a real (in-memory) MongoDB: the paths the unit tests cannot
// reach (queries, aggregations, unique indexes, catch-up). Run with `npm run test:integration`.
// The first run downloads a mongod binary (~100 MB) into the cache.
const { test, before, after } = require('node:test')
const assert = require('node:assert/strict')
const { MongoMemoryServer } = require('mongodb-memory-server')

let mongod
let server
let base
let token
let mongoose

const api = async (method, url, body) => {
  const r = await fetch(base + url, {
    method,
    headers: {
      'content-type': 'application/json',
      ...(token && { authorization: `Bearer ${token}` }),
    },
    body: body && JSON.stringify(body),
  })
  let data = null
  try {
    data = await r.json()
  } catch {
    // no JSON body (e.g. a file download)
  }
  return { status: r.status, data, headers: r.headers }
}

const day = (daysAgo) =>
  new Date(Date.now() - daysAgo * 864e5).toISOString().slice(0, 10)

before(async () => {
  mongod = await MongoMemoryServer.create()
  process.env.MONGO_URI = mongod.getUri('budgee')
  process.env.NODE_ENV = 'test'
  process.env.JWT_SECRET = 'x'.repeat(40)
  process.env.CLIENT_URL = 'http://localhost:5173'
  mongoose = require('mongoose')
  await require('../src/config/db')()
  server = require('../src/app')().listen(0)
  base = `http://127.0.0.1:${server.address().port}`

  const reg = await api('POST', '/api/v1/auth/register', {
    fullName: 'Test User',
    email: 'test@example.com',
    password: 'password123',
  })
  token = reg.data.token
})

after(async () => {
  server?.close()
  await mongoose?.disconnect()
  await mongod?.stop()
})

test('a retried add with the same clientId is stored once', async () => {
  const body = {
    source: 'Salary',
    amount: 85000,
    date: day(3),
    clientId: 'abc-1',
  }
  const first = await api('POST', '/api/v1/income/add', body)
  const again = await api('POST', '/api/v1/income/add', body)
  assert.equal(first.status, 201)
  assert.equal(again.status, 200)
  assert.equal(again.data._id, first.data._id)
  const list = await api('GET', '/api/v1/income/get')
  assert.equal(list.data.data.length, 1)

  // An edit cannot rewrite the clientId, so the dedupe keeps working.
  const edit = await api('PATCH', `/api/v1/income/${first.data._id}`, {
    source: 'Salary',
    amount: 90000,
    date: day(3),
    clientId: 'changed',
  })
  assert.equal(edit.status, 200)
  const retry = await api('POST', '/api/v1/income/add', body)
  assert.equal(retry.data._id, first.data._id)
})

test('list: search, amount range, sort, paging and date range', async () => {
  for (const [category, amount, ago] of [
    ['Food', 400, 1],
    ['Food', 1400, 2],
    ['Rent', 18000, 3],
    ['Coffee', 120, 0],
    ['Travel', 900, 5],
  ])
    await api('POST', '/api/v1/expense/add', {
      category,
      amount,
      date: day(ago),
    })

  const food = await api('GET', '/api/v1/expense/get?q=food')
  assert.equal(food.data.data.length, 2)
  assert.equal(food.data.summary.totalAmount, 1800)

  // `q` is a literal substring, never a regex.
  const regex = await api('GET', '/api/v1/expense/get?q=.*')
  assert.equal(regex.data.data.length, 0)

  const range = await api('GET', '/api/v1/expense/get?min=500&max=2000')
  assert.deepEqual(
    range.data.data.map((r) => r.amount).sort((a, b) => a - b),
    [900, 1400]
  )

  const top = await api('GET', '/api/v1/expense/get?sort=highest&limit=2')
  assert.equal(top.data.data[0].amount, 18000)
  assert.equal(top.data.pagination.pages, 3)

  const dates = await api(
    'GET',
    `/api/v1/expense/get?from=${day(2)}&to=${day(1)}`
  )
  assert.equal(dates.data.data.length, 2)
})

test('overview: rolling window, explicit month range, and validation', async () => {
  const rolling = await api(
    'GET',
    '/api/v1/expense/overview?days=30&tz=Asia/Kolkata'
  )
  assert.ok(rolling.data.length >= 4)

  const ranged = await api(
    'GET',
    `/api/v1/expense/overview?from=${day(2)}&to=${day(1)}`
  )
  assert.equal(ranged.data.length, 2)
  assert.equal(
    ranged.data.reduce((t, r) => t + r.amount, 0),
    1800
  )

  assert.equal(
    (await api('GET', '/api/v1/expense/overview?from=2026-01-01')).status,
    400
  )
})

test("budgets report this month's spend", async () => {
  const saved = await api('PUT', '/api/v1/budget', {
    category: 'Food',
    limit: 3000,
  })
  assert.ok([200, 201].includes(saved.status))
  const list = await api('GET', '/api/v1/budget?tz=Asia/Kolkata')
  const food = list.data.budgets.find(
    (b) => b.category.toLowerCase() === 'food'
  )
  assert.equal(food.limit, 3000)
  assert.equal(typeof food.spent, 'number')
})

test('recurring rules are listed and catch up into transactions', async () => {
  const created = await api('POST', '/api/v1/recurring', {
    type: 'expense',
    name: 'Bus',
    amount: 40,
    frequency: 'daily',
    startDate: day(0),
  })
  assert.ok([200, 201].includes(created.status))
  const before = (await api('GET', '/api/v1/expense/get?q=bus')).data.data
    .length
  assert.ok(before >= 1, "a rule that starts today adds today's entry")
})

test('dashboard totals, Excel export and delete', async () => {
  const dash = await api('GET', '/api/v1/dashboard?tz=Asia/Kolkata')
  assert.equal(dash.status, 200)
  assert.equal(dash.data.totalIncome, 90000)

  const dl = await fetch(base + '/api/v1/expense/downloadexcel', {
    headers: { authorization: `Bearer ${token}` },
  })
  assert.equal(dl.status, 200)
  assert.match(dl.headers.get('content-type') || '', /spreadsheet/)

  const income = (await api('GET', '/api/v1/income/get')).data.data[0]
  assert.equal(
    (await api('DELETE', `/api/v1/income/${income._id}`)).status,
    200
  )
})

test('Excel export honours the same filters as the list', async () => {
  const xlsx = require('xlsx')
  const date = day(50)
  for (const [category, amount] of [
    ['Exportcheck', 10],
    ['Exportcheck', 20],
    ['Exportother', 30],
  ])
    await api('POST', '/api/v1/expense/add', { category, amount, date })
  const rows = async (qs) => {
    const r = await fetch(base + `/api/v1/expense/downloadexcel?${qs}`, {
      headers: { authorization: `Bearer ${token}` },
    })
    assert.equal(r.status, 200)
    const wb = xlsx.read(Buffer.from(await r.arrayBuffer()))
    return xlsx.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]])
  }
  const day50 = `from=${date}&to=${date}`
  assert.equal((await rows(day50)).length, 3)
  assert.equal((await rows(`${day50}&category=exportcheck`)).length, 2)
  assert.equal((await rows(`${day50}&category=exportcheck&min=15`)).length, 1)
  assert.equal((await rows(`${day50}&q=exportother`)).length, 1)
})

test("allowance: set a period, read today's limit, validate, clear", async () => {
  const today = day(0)
  assert.equal(
    (await api('GET', '/api/v1/allowance?tz=UTC')).data.configured,
    false
  )

  const bad = await api('PUT', '/api/v1/allowance', {
    amount: 1000,
    startDate: day(0),
    endDate: day(5),
  })
  assert.equal(bad.status, 400) // the end must not be before the start

  const set = await api('PUT', '/api/v1/allowance?tz=UTC', {
    amount: 100000,
    startDate: today,
    endDate: day(-9),
  })
  assert.equal(set.status, 200, JSON.stringify(set.data))
  assert.equal(set.data.configured, true)
  assert.equal(set.data.budget, 100000)
  assert.equal(set.data.daysLeft, 10)
  assert.equal(set.data.todayLimit, 10000)
  assert.ok(set.data.spent >= 0)

  const zero = await api('PUT', '/api/v1/allowance?tz=UTC', {
    amount: 0,
    startDate: today,
    endDate: day(-9),
  })
  assert.equal(zero.status, 400)

  assert.equal((await api('DELETE', '/api/v1/allowance')).status, 200)
  assert.equal((await api('GET', '/api/v1/allowance')).data.configured, false)
})

test('responses never include password or tokenVersion', async () => {
  const me = await api('GET', '/api/v1/auth/getUser')
  assert.equal(me.status, 200)
  for (const field of ['password', 'tokenVersion', '__v'])
    assert.ok(!(field in me.data), `${field} leaked from getUser`)
  const login = await api('POST', '/api/v1/auth/login', {
    email: 'test@example.com',
    password: 'password123',
  })
  for (const field of ['password', 'tokenVersion', '__v'])
    assert.ok(!(field in login.data.user), `${field} leaked from login`)
})

test('notes are saved, searchable, kept by edits without one, and exported', async () => {
  const add = await api('POST', '/api/v1/expense/add', {
    category: 'NoteTest',
    amount: 12,
    date: day(0),
    note: '  dinner with Asha ',
  })
  assert.equal(add.status, 201)
  assert.equal(add.data.note, 'dinner with Asha')
  const byNote = await api('GET', '/api/v1/expense/get?q=asha')
  assert.equal(byNote.data.data.length, 1)
  // An edit that sends no note keeps it; an empty one clears it.
  const keep = await api('PATCH', `/api/v1/expense/${add.data._id}`, {
    category: 'NoteTest',
    amount: 13,
    date: day(0),
  })
  assert.equal(keep.data.note, 'dinner with Asha')
  const clear = await api('PATCH', `/api/v1/expense/${add.data._id}`, {
    category: 'NoteTest',
    amount: 13,
    date: day(0),
    note: '',
  })
  assert.equal(clear.data.note, '')
  assert.equal(
    (await api('GET', '/api/v1/expense/get?q=asha')).data.data.length,
    0
  )
  await api('DELETE', `/api/v1/expense/${add.data._id}`)
})

test('import: previews, aligns to existing categories, adds both types, skips repeats', async () => {
  await api('POST', '/api/v1/expense/add', {
    category: 'Groceries',
    amount: 100,
    date: '2024-04-03',
  })
  const file = [
    'Txn Date,Description,Category,Amount',
    '03/04/2024,Milk,groceries,"-100.00"', // same as the existing row: skipped
    '04/04/2024,Fuel,FERRY,"-1,250"',
    '05/04/2024,Salary,Pay,"₹50,000"',
    'later,Bad row,Food,10',
  ].join('\n')
  const send = async (mode) => {
    const form = new FormData()
    form.append('file', new Blob([file], { type: 'text/csv' }), 'bank.csv')
    const r = await fetch(`${base}/api/v1/import?mode=${mode}`, {
      method: 'POST',
      headers: { authorization: `Bearer ${token}` },
      body: form,
    })
    return { status: r.status, data: await r.json() }
  }

  const preview = await send('preview')
  assert.equal(preview.status, 200)
  assert.equal(preview.data.toImport, 2)
  assert.equal(preview.data.duplicates, 1)
  assert.equal(preview.data.skippedCount, 1)
  assert.deepEqual(preview.data.range, { from: '2024-04-04', to: '2024-04-05' })
  assert.equal(preview.data.expense.total, 1250)
  assert.equal(preview.data.income.total, 50000)
  assert.equal(
    (await api('GET', '/api/v1/expense/get?q=ferry')).data.data.length,
    0 // a preview writes nothing
  )

  const done = await send('commit')
  assert.equal(done.status, 201)
  assert.equal(done.data.imported, 2)
  const travel = await api('GET', '/api/v1/expense/get?q=ferry')
  assert.equal(travel.data.data[0].category, 'Ferry')
  assert.equal(travel.data.data[0].amount, 1250)
  assert.equal((await send('commit')).data.imported, 0) // importing again adds nothing

  const bad = new FormData()
  bad.append('file', new Blob(['x'], { type: 'text/plain' }), 'notes.txt')
  const rejected = await fetch(`${base}/api/v1/import`, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}` },
    body: bad,
  })
  assert.equal(rejected.status, 400)
})

test('import: edits apply, are remembered for next time, and an import can be undone', async () => {
  const csv = (rows) => ['Date,Narration,Debit,Credit', ...rows].join('\n')
  const send = async (mode, file, edits) => {
    const form = new FormData()
    form.append('file', new Blob([file], { type: 'text/csv' }), 'bank.csv')
    if (edits) form.append('edits', JSON.stringify(edits))
    const r = await fetch(`${base}/api/v1/import?mode=${mode}`, {
      method: 'POST',
      headers: { authorization: `Bearer ${token}` },
      body: form,
    })
    return { status: r.status, data: await r.json() }
  }

  const first = csv([
    '01/06/2024,NEFT-QUARRY WORKS-REF 1,700,',
    '02/06/2024,NEFT-OTHER SHOP-REF 2,50,',
  ])
  const preview = await send('preview', first)
  assert.equal(preview.data.rows.length, 2)
  assert.equal(preview.data.rows[0].name, 'Quarry Works')
  const line = preview.data.rows[0].line
  const skipLine = preview.data.rows[1].line

  const done = await send('commit', first, {
    [line]: { name: 'Stonework' },
    [skipLine]: { skip: true },
  })
  assert.equal(done.data.imported, 1)
  assert.match(done.data.batchId, /^[0-9a-f-]{36}$/)
  const stone = await api('GET', '/api/v1/expense/get?q=stonework')
  assert.equal(stone.data.data.length, 1)

  // The same source in a later file is already filed under the edited category.
  const later = await send(
    'preview',
    csv(['09/06/2024,NEFT-QUARRY WORKS-REF 9,800,'])
  )
  assert.equal(later.data.rows[0].name, 'Stonework')

  const undone = await api('DELETE', `/api/v1/import/${done.data.batchId}`)
  assert.equal(undone.status, 200)
  assert.equal(
    (await api('GET', '/api/v1/expense/get?q=stonework')).data.data.length,
    0
  )
  assert.equal(
    (await api('DELETE', `/api/v1/import/${done.data.batchId}`)).status,
    404
  )
  assert.equal((await api('DELETE', '/api/v1/import/not-an-id')).status, 400)
})

test('import: a same-amount row a day apart is flagged, and unknown headers ask for a mapping', async () => {
  await api('POST', '/api/v1/expense/add', {
    category: 'Cabs',
    amount: 321,
    date: '2024-07-10',
  })
  const send = async (file, mapping) => {
    const form = new FormData()
    form.append('file', new Blob([file], { type: 'text/csv' }), 'x.csv')
    if (mapping) form.append('mapping', JSON.stringify(mapping))
    const r = await fetch(`${base}/api/v1/import?mode=preview`, {
      method: 'POST',
      headers: { authorization: `Bearer ${token}` },
      body: form,
    })
    return { status: r.status, data: await r.json() }
  }
  const near = await send('Date,Amount,Category\n11/07/2024,321,Taxi\n')
  assert.equal(near.data.rows[0].maybe, true)

  const odd = 'When,Paid,What\n01/08/2024,99,Chai\n'
  const need = await send(odd)
  assert.equal(need.status, 400)
  assert.equal(need.data.code, 'NEEDS_MAPPING')
  assert.deepEqual(need.data.needsMapping.headers, ['When', 'Paid', 'What'])
  const mapped = await send(odd, { date: 0, amount: 1, name: 2 })
  assert.equal(mapped.status, 200)
  assert.equal(mapped.data.rows[0].amount, 99)
})

test('profile: name can change, the email cannot, and a password change needs the old one', async () => {
  const bad = await api('PATCH', '/api/v1/auth/profile', {
    email: 'new@example.com',
  })
  assert.equal(bad.status, 400) // unknown field: the email is not editable
  const renamed = await api('PATCH', '/api/v1/auth/profile', {
    fullName: '  Renamed User ',
  })
  assert.equal(renamed.status, 200)
  assert.equal(renamed.data.fullName, 'Renamed User')
  assert.equal(renamed.data.email, 'test@example.com')
  assert.equal(
    (await api('PATCH', '/api/v1/auth/profile', { fullName: ' ' })).status,
    400
  )
  const removed = await api('PATCH', '/api/v1/auth/profile', {
    profileImageUrl: null,
  })
  assert.equal(removed.data.profileImageUrl, null)
  assert.equal(
    (
      await api('PATCH', '/api/v1/auth/profile', {
        profileImageUrl: 'https://evil.example/x.png',
      })
    ).status,
    400
  )

  const wrong = await api('POST', '/api/v1/auth/change-password', {
    currentPassword: 'not-it',
    newPassword: 'password456',
  })
  assert.equal(wrong.status, 400)
  assert.equal(wrong.data.message, 'Your current password is incorrect')
  const changed = await api('POST', '/api/v1/auth/change-password', {
    currentPassword: 'password123',
    newPassword: 'password456',
  })
  assert.equal(changed.status, 200)
  assert.ok(changed.data.token)
  const login = await api('POST', '/api/v1/auth/login', {
    email: 'test@example.com',
    password: 'password456',
  })
  assert.equal(login.status, 200)
  // Put it back so later tests can still sign in.
  await api('POST', '/api/v1/auth/change-password', {
    currentPassword: 'password456',
    newPassword: 'password123',
  })
  // Guessing the current password is throttled per account.
  let last
  for (let i = 0; i < 6; i++)
    last = await api('POST', '/api/v1/auth/change-password', {
      currentPassword: `guess-${i}`,
      newPassword: 'password789',
    })
  assert.equal(last.status, 429)
})

test("another user cannot read, edit or delete someone else's data", async () => {
  const owned = (await api('GET', '/api/v1/expense/get?limit=1')).data.data[0]
  const mine = token
  const reg = await api('POST', '/api/v1/auth/register', {
    fullName: 'Other',
    email: 'other@example.com',
    password: 'password123',
  })
  token = reg.data.token
  try {
    assert.equal((await api('GET', '/api/v1/expense/get')).data.data.length, 0)
    const edit = await api('PATCH', `/api/v1/expense/${owned._id}`, {
      category: 'Hacked',
      amount: 1,
      date: day(0),
    })
    assert.equal(edit.status, 404)
    assert.equal(
      (await api('DELETE', `/api/v1/expense/${owned._id}`)).status,
      404
    )
  } finally {
    token = mine
  }
  // Still intact for the owner.
  const still = await api('GET', '/api/v1/expense/get?q=hacked')
  assert.equal(still.data.data.length, 0)
})

test('failed logins are throttled per account, even from many IPs', async () => {
  let last
  for (let i = 0; i < 11; i++)
    last = await api('POST', '/api/v1/auth/login', {
      email: 'victim@example.com',
      password: `wrong-${i}`,
    })
  assert.equal(last.status, 429)
  // A different account is unaffected.
  const other = await api('POST', '/api/v1/auth/login', {
    email: 'test@example.com',
    password: 'password123',
  })
  assert.equal(other.status, 200)
})

test('sign-ups for a taken email are rejected and rate limited', async () => {
  const taken = {
    fullName: 'Dup',
    email: 'test@example.com',
    password: 'password123',
  }
  let last
  for (let i = 0; i < 9; i++)
    last = await api('POST', '/api/v1/auth/register', taken)
  assert.equal(last.status, 429)
})

test('categories: starter set, canonical names, rename, merge and delete rules', async () => {
  // A new name typed on a transaction becomes a category; "tea" reuses "Tea".
  await api('POST', '/api/v1/expense/add', {
    category: 'Tea',
    amount: 20,
    date: day(1),
  })
  const again = await api('POST', '/api/v1/expense/add', {
    category: 'tea',
    amount: 30,
    date: day(1),
  })
  assert.equal(again.data.category, 'Tea')

  const list = await api('GET', '/api/v1/category?type=expense')
  const names = list.data.items.map((c) => c.name)
  assert.ok(names.includes('Food'), 'starter set is seeded')
  const tea = list.data.items.find((c) => c.name === 'Tea')
  assert.equal(tea.count, 2)

  // Duplicate names clash regardless of case.
  const dup = await api('POST', '/api/v1/category', {
    type: 'expense',
    name: 'TEA',
  })
  assert.equal(dup.status, 409)

  // A budget follows a rename, and past transactions are relabelled.
  await api('PUT', '/api/v1/budget', { category: 'Tea', limit: 500 })
  const renamed = await api('PATCH', `/api/v1/category/${tea.id}`, {
    name: 'Chai',
    color: 'amber',
  })
  assert.equal(renamed.status, 200)
  assert.equal(renamed.data.color, 'amber')
  const chai = await api('GET', '/api/v1/expense/get?category=chai')
  assert.equal(chai.data.data.length, 2)
  const budgets = await api('GET', '/api/v1/budget')
  assert.ok(budgets.data.budgets.some((b) => b.category === 'Chai'))

  // A used category can't be deleted; merging moves everything and removes it.
  assert.equal((await api('DELETE', `/api/v1/category/${tea.id}`)).status, 409)
  const food = list.data.items.find((c) => c.name === 'Food')
  const foodBefore = (await api('GET', '/api/v1/expense/get?category=food'))
    .data.data.length
  const merged = await api('POST', `/api/v1/category/${tea.id}/merge`, {
    into: food.id,
  })
  assert.equal(merged.status, 200)
  const foodRows = await api('GET', '/api/v1/expense/get?category=food')
  assert.equal(foodRows.data.data.length, foodBefore + 2)
  const after = await api('GET', '/api/v1/category?type=expense')
  assert.ok(!after.data.items.some((c) => c.name === 'Chai'))

  // An unused category can be deleted.
  const made = await api('POST', '/api/v1/category', {
    type: 'income',
    name: 'Side gig',
  })
  assert.equal(made.status, 201)
  assert.equal(
    (await api('DELETE', `/api/v1/category/${made.data.id}`)).status,
    200
  )
})

test('every error leaves as { message, code } and deletes answer { message }', async () => {
  const missing = await api(
    'DELETE',
    '/api/v1/expense/507f1f77bcf86cd799439011'
  )
  assert.equal(missing.status, 404)
  assert.deepEqual(missing.data, {
    message: "We couldn't find that expense",
    code: 'NOT_FOUND',
  })

  const invalid = await api('POST', '/api/v1/expense/add', {
    category: '',
    amount: -1,
  })
  assert.equal(invalid.status, 400)
  assert.equal(invalid.data.code, 'VALIDATION_ERROR')
  assert.ok(Array.isArray(invalid.data.errors))

  const unknown = await api('GET', '/api/v1/nope')
  assert.equal(unknown.data.code, 'NOT_FOUND')

  const saved = token
  token = null
  const anon = await api('GET', '/api/v1/dashboard')
  token = saved
  assert.equal(anon.status, 401)
  assert.equal(anon.data.code, 'UNAUTHORIZED')

  const made = await api('POST', '/api/v1/expense/add', {
    category: 'Tmp',
    amount: 5,
    date: day(1),
  })
  const gone = await api('DELETE', `/api/v1/expense/${made.data._id}`)
  assert.deepEqual(gone.data, { message: 'Expense deleted successfully' })
})

test('recurring rules and budgets use the category list spelling and follow renames', async () => {
  const made = await api('POST', '/api/v1/category', {
    type: 'expense',
    name: 'Gym',
  })
  const startDate = new Date().toISOString().slice(0, 10)
  const rule = await api('POST', '/api/v1/recurring', {
    type: 'expense',
    name: 'gym',
    amount: 999,
    frequency: 'monthly',
    startDate,
  })
  assert.equal(rule.data.item.name, 'Gym')
  const budget = await api('PUT', '/api/v1/budget', {
    category: 'GYM',
    limit: 2000,
  })
  assert.equal(budget.data.category, 'Gym')

  await api('PATCH', `/api/v1/category/${made.data.id}`, { name: 'Fitness' })
  const rules = await api('GET', '/api/v1/recurring')
  assert.ok(rules.data.items.some((r) => r.name === 'Fitness'))
  assert.ok(!rules.data.items.some((r) => r.name === 'Gym'))
})

test('trips/groups: tag transactions, totals, filter, untag on delete', async () => {
  const goa = await api('POST', '/api/v1/group', {
    name: 'Goa trip',
    kind: 'trip',
    icon: '🏖️',
    color: 'cyan',
    startDate: day(10),
    endDate: day(5),
  })
  assert.equal(goa.status, 201)
  assert.equal(goa.data.expense, 0)
  const dup = await api('POST', '/api/v1/group', { name: 'GOA TRIP' })
  assert.equal(dup.status, 409)
  const backwards = await api('POST', '/api/v1/group', {
    name: 'Bad dates',
    startDate: day(1),
    endDate: day(5),
  })
  assert.equal(backwards.status, 400)

  const groupId = goa.data.id
  const hotel = await api('POST', '/api/v1/expense/add', {
    category: 'Stay',
    amount: 5000,
    date: day(8),
    groupId,
  })
  await api('POST', '/api/v1/expense/add', {
    category: 'Food',
    amount: 1200.5,
    date: day(7),
    groupId,
  })
  await api('POST', '/api/v1/income/add', {
    source: 'Refund',
    amount: 700,
    date: day(6),
    groupId,
  })
  await api('POST', '/api/v1/expense/add', {
    category: 'Misc',
    amount: 33,
    date: day(2),
  }) // untagged
  assert.equal(hotel.data.groupId, groupId)

  const detail = await api('GET', `/api/v1/group/${groupId}`)
  assert.equal(detail.data.expense, 6200.5)
  assert.equal(detail.data.income, 700)
  assert.equal(detail.data.net, -5500.5)
  assert.equal(detail.data.count, 3)
  assert.equal(detail.data.expenseByCategory[0].name, 'Stay')
  assert.equal(detail.data.biggest[0].category, 'Stay')
  assert.equal(detail.data.biggest[0].amount, 5000)
  assert.equal(detail.data.biggest.length, 2)

  const tagged = await api('GET', `/api/v1/expense/get?groupId=${groupId}`)
  assert.equal(tagged.data.pagination.total, 2)
  assert.equal(tagged.data.summary.totalAmount, 6200.5)

  // Someone else's (or a missing) group can't be used; null removes the tag.
  const ghost = await api('POST', '/api/v1/expense/add', {
    category: 'Food',
    amount: 10,
    date: day(1),
    groupId: 'a'.repeat(24),
  })
  assert.equal(ghost.status, 400)
  const untag = await api('PATCH', `/api/v1/expense/${hotel.data._id}`, {
    category: 'Stay',
    amount: 5000,
    date: day(8),
    groupId: null,
  })
  assert.equal(untag.data.groupId, undefined)
  const afterUntag = await api('GET', `/api/v1/group/${groupId}`)
  assert.equal(afterUntag.data.expense, 1200.5)
  // Editing without groupId leaves the tag alone.
  const keep = await api('GET', `/api/v1/expense/get?groupId=${groupId}`)
  const food = keep.data.data[0]
  await api('PATCH', `/api/v1/expense/${food._id}`, {
    category: 'Food',
    amount: 1300,
    date: day(7),
  })
  assert.equal(
    (await api('GET', `/api/v1/group/${groupId}`)).data.expense,
    1300
  )

  const list = await api('GET', '/api/v1/group')
  assert.equal(list.data.items[0].name, 'Goa trip')

  const dash = await api('GET', '/api/v1/dashboard')
  assert.equal(dash.data.groups[0].id, groupId)
  assert.equal(dash.data.months.length, 2)
  assert.match(dash.data.months[0].month, /^\d{4}-\d{2}$/)

  const gone = await api('DELETE', `/api/v1/group/${groupId}`)
  assert.equal(gone.status, 200)
  const after = await api('GET', `/api/v1/expense/get?q=Food`)
  assert.ok(after.data.data.every((t) => t.groupId === undefined))
  assert.equal((await api('GET', `/api/v1/group/${groupId}`)).status, 404)
})

test('transaction: income and expenses merged, filtered and charted together', async () => {
  const inc = await api('GET', '/api/v1/income/get?limit=100')
  const exp = await api('GET', '/api/v1/expense/get?limit=100')
  const all = await api('GET', '/api/v1/transaction/get?limit=100')
  assert.equal(all.status, 200)
  assert.equal(
    all.data.pagination.total,
    inc.data.pagination.total + exp.data.pagination.total
  )
  assert.equal(all.data.summary.income, inc.data.summary.totalAmount)
  assert.equal(all.data.summary.expense, exp.data.summary.totalAmount)
  const times = all.data.data.map((t) => new Date(t.date).getTime())
  assert.deepEqual(
    times,
    [...times].sort((a, b) => b - a)
  )
  assert.ok(all.data.data.every((t) => t.name && t.type))
  assert.ok(all.data.data.some((t) => t.type === 'income'))

  const onlyIncome = await api('GET', '/api/v1/transaction/get?type=income')
  assert.ok(onlyIncome.data.data.every((t) => t.type === 'income'))
  assert.equal(onlyIncome.data.pagination.total, inc.data.pagination.total)

  const q = await api('GET', '/api/v1/transaction/get?q=refund')
  assert.ok(q.data.data.every((t) => /refund/i.test(t.name + (t.note ?? ''))))

  const bad = await api('GET', '/api/v1/transaction/get?type=nope')
  assert.equal(bad.status, 400)

  const chart = await api('GET', '/api/v1/transaction/overview?days=365')
  assert.equal(chart.status, 200)
  assert.ok(chart.data.every((d) => 'income' in d && 'expense' in d))
})

test('dashboard months carry this month and last, and the month detail is gone', async () => {
  const month = new Date().toISOString().slice(0, 7)
  const dash = await api('GET', '/api/v1/dashboard?tz=UTC')
  const card = dash.data.months.find((m) => m.month === month)
  assert.ok(card.expense > 0)
  assert.equal(card.net, card.income - card.expense)
  const gone = await api('GET', `/api/v1/dashboard/month?month=${month}`)
  assert.equal(gone.status, 404)
})

test('the list filters the duplicate check relies on: name, amount and day', async () => {
  const date = day(40)
  const add = await api('POST', '/api/v1/expense/add', {
    category: 'Dupcheck',
    amount: 123.45,
    date,
  })
  assert.equal(add.status, 201, JSON.stringify(add.data))
  const ask = (over) => {
    const q = new URLSearchParams({
      type: 'expense',
      category: 'dupcheck',
      min: '123.45',
      max: '123.45',
      from: date,
      to: date,
      limit: '1',
      ...over,
    })
    return api('GET', `/api/v1/transaction/get?${q}`)
  }
  assert.equal((await ask({})).data.pagination.total, 1)
  assert.equal((await ask({ min: '123', max: '123' })).data.pagination.total, 0)
  assert.equal((await ask({ category: 'other' })).data.pagination.total, 0)
  const other = day(41)
  assert.equal((await ask({ from: other, to: other })).data.pagination.total, 0)
})

test('a recurring rule tagged with a trip tags the entries it creates', async () => {
  const g = await api('POST', '/api/v1/group', {
    name: 'Rule Trip',
    kind: 'trip',
  })
  const rule = await api('POST', '/api/v1/recurring', {
    name: 'Cab',
    amount: 50,
    type: 'expense',
    frequency: 'monthly',
    startDate: day(0),
    groupId: g.data.id,
  })
  assert.equal(rule.status, 201, JSON.stringify(rule.data))
  assert.equal(rule.data.item.groupId, g.data.id)
  const rows = await api('GET', `/api/v1/expense/get?groupId=${g.data.id}`)
  assert.equal(rows.data.data.length, 1)

  const bad = await api('POST', '/api/v1/recurring', {
    name: 'Cab',
    amount: 50,
    type: 'expense',
    frequency: 'monthly',
    startDate: day(0),
    groupId: 'a'.repeat(24),
  })
  assert.equal(bad.status, 404)

  await api('DELETE', `/api/v1/group/${g.data.id}`)
  const list = await api('GET', '/api/v1/recurring')
  assert.equal(
    list.data.items.find((i) => i.id === rule.data.item.id).groupId,
    null
  )
})
