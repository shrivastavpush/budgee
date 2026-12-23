const test = require('node:test')
const assert = require('node:assert/strict')
const mongoose = require('mongoose')
const { MongoMemoryServer } = require('mongodb-memory-server')
const controller = require('./account.controller')
const Snapshot = require('./account.snapshot.model')
const { createBody } = require('./account.schemas')

// Runs the real controller against an in-memory MongoDB (binary is cached by
// mongodb-memory-server; the suite is skipped if it can't start).
let mongod
const call = async (fn, req) => {
  const out = {}
  const res = {
    status(c) {
      out.status = c
      return this
    },
    json(b) {
      out.body = b
      return this
    },
  }
  await fn(req, res)
  return out
}
const uid = () => new mongoose.Types.ObjectId()
const make = (userId, body) =>
  call(controller.createAccount, {
    userId,
    valid: { body: createBody.parse(body) },
  })

test.before(async () => {
  try {
    mongod = await MongoMemoryServer.create()
    await mongoose.connect(mongod.getUri())
  } catch {
    mongod = null
  }
})
test.after(async () => {
  await mongoose.disconnect()
  await mongod?.stop()
})

test('accounts are scoped per user and keep one snapshot per day', async (t) => {
  if (!mongod) return t.skip('in-memory MongoDB unavailable')
  const a = uid()
  const b = uid()
  const created = await make(a, { name: 'Bank', kind: 'bank', balance: 1000 })
  assert.equal(created.status, 201)
  await make(a, { name: 'Card', kind: 'credit', balance: 400 })
  await make(b, { name: 'Other', kind: 'cash', balance: 5 })

  const list = await call(controller.listAccounts, { userId: a })
  assert.equal(list.body.items.length, 2)
  assert.equal(list.body.netWorth, 600)
  assert.equal(await Snapshot.countDocuments({ userId: a }), 1)

  // Another user can't edit or delete it.
  const params = { id: String(created.body.id) }
  const edit = await call(controller.updateAccount, {
    userId: b,
    params,
    valid: { body: { balanceCents: 1 } },
  })
  assert.equal(edit.status, 404)
  const del = await call(controller.deleteAccount, { userId: b, params })
  assert.equal(del.status, 404)

  const mine = await call(controller.deleteAccount, { userId: a, params })
  assert.equal(mine.body.message, 'Account deleted successfully')
  const hist = await call(controller.history, {
    userId: a,
    valid: { query: { days: 30 } },
  })
  assert.equal(hist.body.items.length, 1)
  assert.equal(hist.body.items[0].netWorth, -400)
})
