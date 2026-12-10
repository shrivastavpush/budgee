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
    retryDelays: [],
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

test('a GET that failed for a transient reason is retried; writes are not', async () => {
  const run = (method, failures) => {
    let calls = 0
    const waits = []
    const api = createApiClient({
      retryDelays: [5, 10],
      sleep: async (ms) => waits.push(ms),
      fetchImpl: async () =>
        ++calls <= failures ? json(503, {}) : json(200, { ok: true }),
    })
    return api[method]('/a', ...(method === 'post' ? [{}] : [])).then(
      (res) => ({ calls, waits, res }),
      (error) => ({ calls, waits, error })
    )
  }
  const recovered = await run('get', 2)
  assert.equal(recovered.calls, 3)
  assert.deepEqual(recovered.waits, [5, 10])
  assert.equal(recovered.res.data.ok, true)

  const gaveUp = await run('get', 9)
  assert.equal(gaveUp.calls, 3) // first try + 2 retries
  assert.equal(gaveUp.error.response.status, 503)

  const write = await run('post', 1)
  assert.equal(write.calls, 1)
})

test('a 4xx is never retried', async () => {
  let calls = 0
  const api = createApiClient({
    retryDelays: [1],
    sleep: async () => {},
    fetchImpl: async () => (calls++, json(404, {})),
  })
  await assert.rejects(api.get('/a'))
  assert.equal(calls, 1)
})
