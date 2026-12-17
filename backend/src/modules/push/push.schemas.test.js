const { test } = require('node:test')
const assert = require('node:assert/strict')
const { subscribeBody, updateBody } = require('./push.schemas')

const sub = {
  endpoint: 'https://fcm.googleapis.com/fcm/send/abc123',
  keys: {
    p256dh: 'BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQ',
    auth: 'tBHItJI5svbpez7KI4CCXB',
  },
}

test('a valid subscription is flattened for the model; a bad time zone becomes UTC', () => {
  const r = subscribeBody.parse({
    subscription: sub,
    tz: 'Mars/Base',
    hour: 20,
  })
  assert.equal(r.endpoint, sub.endpoint)
  assert.equal(r.p256dh, sub.keys.p256dh)
  assert.equal(r.tz, 'UTC')
  assert.equal(r.hour, 20)
})

test('a subscription pointing anywhere but a push service is rejected', () => {
  const bad = { ...sub, endpoint: 'http://169.254.169.254/latest' }
  assert.equal(subscribeBody.safeParse({ subscription: bad }).success, false)
  assert.equal(
    subscribeBody.safeParse({
      subscription: { ...sub, keys: { p256dh: '<script>', auth: 'x' } },
    }).success,
    false
  )
})

test('hours outside 0-23 and empty updates are rejected', () => {
  assert.equal(
    updateBody.safeParse({ endpoint: sub.endpoint, hour: 24 }).success,
    false
  )
  assert.equal(updateBody.safeParse({ endpoint: sub.endpoint }).success, false)
  assert.equal(
    updateBody.safeParse({ endpoint: sub.endpoint, hour: null }).success,
    true
  )
})
