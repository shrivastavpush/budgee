import { test } from 'node:test'
import assert from 'node:assert/strict'

const memory = () => {
  const m = new Map()
  return {
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
  }
}

const fresh = async () => {
  globalThis.localStorage = memory()
  globalThis.sessionStorage = memory()
  return import('./lockStore.js')
}

const cfg = (timeoutMs) => ({ pin: { salt: 's', hash: 'h' }, timeoutMs })

test('no lock configured: never starts locked', async () => {
  const s = await fresh()
  assert.equal(s.shouldStartLocked(null), false)
})

test('fresh launch (no session flag) starts locked', async () => {
  const s = await fresh()
  assert.equal(s.shouldStartLocked(cfg(60_000)), true)
})

test('a reload while in use does not lock, whatever the delay', async () => {
  const s = await fresh()
  s.markUnlocked()
  s.markActive()
  for (const t of [0, 60_000, 300_000])
    assert.equal(s.shouldStartLocked(cfg(t), Date.now() + 2000), false)
})

test('coming back after the chosen delay locks', async () => {
  const s = await fresh()
  s.markUnlocked()
  s.markActive()
  const later = Date.now() + 61_000
  assert.equal(s.shouldStartLocked(cfg(60_000), later), true)
  assert.equal(s.shouldStartLocked(cfg(300_000), later), false)
})
