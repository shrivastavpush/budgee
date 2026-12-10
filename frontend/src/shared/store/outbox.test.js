import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createOutbox } from './outbox.js'

const memory = () => {
  const m = new Map()
  return {
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => m.set(k, v),
    removeItem: (k) => m.delete(k),
  }
}
const entry = (id) => ({ id, kind: 'expense', payload: { amount: 1 } })
const netErr = () => Object.assign(new Error('Network Error'), {})
const http = (status) => Object.assign(new Error('x'), { response: { status } })

test('flush sends oldest first and empties the queue', async () => {
  const ob = createOutbox(memory())
  ob.add(entry('a'))
  ob.add(entry('b'))
  const seen = []
  const r = await ob.flush(async (e) => seen.push(e.id))
  assert.deepEqual(seen, ['a', 'b'])
  assert.deepEqual(r, { sent: 2, dropped: 0, remaining: 0 })
})

test('stops at the first network failure and keeps the rest', async () => {
  const ob = createOutbox(memory())
  ob.add(entry('a'))
  ob.add(entry('b'))
  ob.add(entry('c'))
  let n = 0
  const r = await ob.flush(async () => {
    if (++n === 2) throw netErr()
  })
  assert.deepEqual(r, { sent: 1, dropped: 0, remaining: 2 })
  assert.deepEqual(
    ob.list().map((e) => e.id),
    ['b', 'c']
  )
})

test('drops entries the server rejects for good, retries server errors', async () => {
  const ob = createOutbox(memory())
  ob.add(entry('bad'))
  ob.add(entry('later'))
  let r = await ob.flush(async (e) => {
    if (e.id === 'bad') throw http(400)
  })
  assert.deepEqual(r, { sent: 1, dropped: 1, remaining: 0 })
  ob.add(entry('x'))
  r = await ob.flush(async () => {
    throw http(503)
  })
  assert.deepEqual(r, { sent: 0, dropped: 0, remaining: 1 })
})
