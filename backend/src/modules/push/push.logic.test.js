const { test } = require('node:test')
const assert = require('node:assert/strict')
const {
  isPushEndpoint,
  localParts,
  dueKinds,
  dailyMarker,
  weeklyMarker,
  weeklyMessage,
} = require('./push.logic')

test('only real browser push services are accepted as endpoints', () => {
  assert.equal(isPushEndpoint('https://fcm.googleapis.com/fcm/send/abc'), true)
  assert.equal(
    isPushEndpoint('https://updates.push.services.mozilla.com/wpush/v2/x'),
    true
  )
  assert.equal(isPushEndpoint('https://web.push.apple.com/QL3'), true)
  // Internal / lookalike / downgraded addresses are refused (SSRF).
  for (const bad of [
    'http://fcm.googleapis.com/x',
    'https://169.254.169.254/latest/meta-data',
    'https://localhost/x',
    'https://fcm.googleapis.com.evil.com/x',
    'https://evil.com/fcm.googleapis.com',
    'https://user:pw@fcm.googleapis.com/x',
    'https://fcm.googleapis.com:8443/x',
    'not a url',
    42,
    null,
  ])
    assert.equal(isPushEndpoint(bad), false, String(bad))
})

test('local day, hour and weekday follow the time zone', () => {
  // 2026-12-20 (a Sunday) 13:30 UTC = 19:00 in Kolkata.
  const now = new Date('2026-12-20T13:30:00Z')
  assert.deepEqual(localParts('Asia/Kolkata', now), {
    date: '2026-12-20',
    hour: 19,
    weekday: 0,
  })
  assert.deepEqual(localParts('UTC', now), {
    date: '2026-12-20',
    hour: 13,
    weekday: 0,
  })
  assert.equal(localParts('Pacific/Auckland', now).date, '2026-12-21')
})

test('a reminder is due in its hour, once per local day', () => {
  const now = new Date('2026-12-17T15:00:00Z') // 20:30 in Kolkata -> hour 20
  const sub = { tz: 'Asia/Kolkata', hour: 20, weekly: false }
  assert.deepEqual(dueKinds(sub, now), { due: ['daily'], date: '2026-12-17' })
  assert.deepEqual(dueKinds({ ...sub, lastDaily: '2026-12-17' }, now).due, [])
  assert.deepEqual(dueKinds({ ...sub, hour: 9 }, now).due, [])
  assert.deepEqual(dueKinds({ ...sub, hour: null }, now).due, [])
})

test('the weekly recap is due on Sunday at 7pm local, once', () => {
  const sunday7pm = new Date('2026-12-20T13:30:00Z')
  const sub = { tz: 'Asia/Kolkata', hour: null, weekly: true }
  assert.deepEqual(dueKinds(sub, sunday7pm).due, ['weekly'])
  assert.deepEqual(
    dueKinds({ ...sub, lastWeekly: '2026-12-20' }, sunday7pm).due,
    []
  )
  assert.deepEqual(dueKinds(sub, new Date('2026-12-19T13:30:00Z')).due, []) // Saturday
  assert.deepEqual(dueKinds({ ...sub, weekly: false }, sunday7pm).due, [])
})

test('the weekly message compares with the week before, and stays quiet with no spending', () => {
  assert.equal(weeklyMessage(0, 100), null)
  assert.match(
    weeklyMessage(1200, 1000).body,
    /₹1,200 .* 20% more than the week before/
  )
  assert.match(weeklyMessage(800, 1000).body, /20% less/)
  assert.doesNotMatch(weeklyMessage(500, 0).body, /than the week before/)
})

test('budget message only at the crossing (80% or over)', () => {
  const { budgetMessage } = require('./push.logic')
  const limit = 100000
  // 70% -> 85%: first time past 80%
  assert.match(budgetMessage('Food', limit, 85000, 15000).title, /80% used/)
  // 85% -> 90%: still above 80%, stay quiet
  assert.equal(budgetMessage('Food', limit, 90000, 5000), null)
  // 95% -> 110%: over the limit
  assert.match(budgetMessage('Food', limit, 110000, 15000).title, /is over/)
  // already over: quiet
  assert.equal(budgetMessage('Food', limit, 120000, 10000), null)
  // one expense jumping from 10% to over the limit says "over", once
  assert.match(budgetMessage('Food', limit, 150000, 140000).title, /is over/)
  assert.equal(budgetMessage('Food', limit, 50000, 10000), null)
})

test('a late tick still sends once, within 3 hours', () => {
  const sub = { tz: 'Asia/Kolkata', hour: 20, weekly: false }
  // 22:30 local: two hours late, still due
  assert.deepEqual(dueKinds(sub, new Date('2026-12-17T17:00:00Z')).due, [
    'daily',
  ])
  // 23:30 local: too late
  assert.deepEqual(dueKinds(sub, new Date('2026-12-17T18:00:00Z')).due, [])
  // before the hour: not yet
  assert.deepEqual(dueKinds(sub, new Date('2026-12-17T13:00:00Z')).due, [])
})

test('saving a setting after its time has passed pushes the first reminder to tomorrow', () => {
  const evening = new Date('2026-12-17T15:00:00Z') // 20:30 in Kolkata
  assert.equal(dailyMarker('Asia/Kolkata', 20, evening), '2026-12-17')
  assert.equal(dailyMarker('Asia/Kolkata', 21, evening), null)
  assert.equal(dailyMarker('Asia/Kolkata', null, evening), null)
  const sunday8pm = new Date('2026-12-20T14:30:00Z')
  assert.equal(weeklyMarker('Asia/Kolkata', sunday8pm), '2026-12-20')
  assert.equal(weeklyMarker('Asia/Kolkata', evening), null) // a Thursday
})
