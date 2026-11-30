import { test, beforeEach } from 'node:test'
import assert from 'node:assert/strict'

// Minimal localStorage for Node.
const store = new Map()
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
}

const { getToken, setToken, clearToken, hasToken, hasSessionHint } =
  await import('./tokenStore.js')

beforeEach(() => {
  clearToken()
  store.clear()
})

test('token is kept in memory only; storage only holds a non-secret hint', () => {
  setToken('secret-jwt')
  assert.equal(getToken(), 'secret-jwt')
  assert.equal(hasToken(), true)
  assert.equal(hasSessionHint(), true)
  assert.ok(![...store.values()].includes('secret-jwt'))
})

test('clearToken wipes both the token and the hint', () => {
  setToken('x')
  clearToken()
  assert.equal(getToken(), null)
  assert.equal(hasSessionHint(), false)
})
