import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createApiClient } from './apiClientCore.js'

const json = (status, body) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })

test('sends params, a JSON body and the bearer token', async () => {
  let seen
  const api = createApiClient({
    baseURL: '/x',
    getToken: () => 'tok',
    fetchImpl: async (url, init) => {
      seen = { url, init }
      return json(200, { ok: true })
    },
  })
  const res = await api.post(
    '/a',
    { n: 1 },
    { params: { page: 2, skip: undefined, q: 'a b' } }
  )
  assert.equal(seen.url, '/x/a?page=2&q=a+b')
  assert.equal(seen.init.method, 'POST')
  assert.equal(seen.init.body, '{"n":1}')
  assert.equal(seen.init.headers.Authorization, 'Bearer tok')
  assert.equal(seen.init.credentials, 'include')
  assert.deepEqual(res.data, { ok: true })
})

test('errors carry response.status and response.data like axios', async () => {
  const api = createApiClient({
    fetchImpl: async () => json(409, { message: 'Taken', code: 'CONFLICT' }),
  })
  await assert.rejects(api.get('/a'), (e) => {
    assert.equal(e.response.status, 409)
    assert.equal(e.response.data.message, 'Taken')
    return true
  })
})

test('a network failure has no response; a timeout has code ECONNABORTED', async () => {
  const down = createApiClient({
    fetchImpl: async () => {
      throw new TypeError('Failed to fetch')
    },
  })
  await assert.rejects(
    down.get('/a'),
    (e) => !e.response && e.code === 'ERR_NETWORK' && Boolean(e.request)
  )

  const slow = createApiClient({
    timeout: 5,
    fetchImpl: (_url, init) =>
      new Promise((_resolve, reject) =>
        init.signal.addEventListener('abort', () =>
          reject(new Error('aborted'))
        )
      ),
  })
  await assert.rejects(slow.get('/a'), (e) => e.code === 'ECONNABORTED')
})

test('a 401 refreshes once and retries with the new token', async () => {
  const calls = []
  let refreshed = 0
  const api = createApiClient({
    getToken: () => 'old',
    refresh: async () => {
      refreshed++
      return 'new'
    },
    fetchImpl: async (_url, init) => {
      calls.push(init.headers.Authorization)
      return init.headers.Authorization === 'Bearer new'
        ? json(200, { ok: 1 })
        : json(401, { message: 'expired' })
    },
  })
  const res = await api.get('/a')
  assert.equal(res.data.ok, 1)
  assert.equal(refreshed, 1)
  assert.deepEqual(calls, ['Bearer old', 'Bearer new'])
})

test('a transient refresh failure does not sign the user out', async () => {
  let signedOut = 0
  const api = createApiClient({
    refresh: async () => {
      throw Object.assign(new Error('offline'), { code: 'ERR_NETWORK' })
    },
    onUnauthorized: () => signedOut++,
    fetchImpl: async () => json(401, { message: 'expired' }),
  })

  await assert.rejects(api.get('/private'), (error) => {
    assert.equal(error.code, 'ERR_NETWORK')
    return true
  })
  assert.equal(signedOut, 0)
})

test('auth urls are never refreshed, and an unrecoverable 401 signs out', async () => {
  let signedOut = 0
  const api = createApiClient({
    refresh: async () => {
      throw new Error('should not run')
    },
    isAuthUrl: (u) => ['/login', '/google'].includes(u),
    onUnauthorized: () => signedOut++,
    fetchImpl: async () => json(401, { message: 'no' }),
  })
  await assert.rejects(api.post('/login', {}), (e) => e.response.status === 401)
  await assert.rejects(
    api.post('/google', {}),
    (e) => e.response.status === 401
  )
  assert.equal(signedOut, 2)

  const failing = createApiClient({
    refresh: async () => {
      throw Object.assign(new Error('x'), { response: { status: 401 } })
    },
    onUnauthorized: () => signedOut++,
    fetchImpl: async () => json(401, {}),
  })
  await assert.rejects(failing.get('/a'))
  assert.equal(signedOut, 3)
})
