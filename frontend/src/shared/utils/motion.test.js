import { test } from 'node:test'
import assert from 'node:assert/strict'
import { resolveMotion } from './motion.js'
import {
  IOS_TAPS,
  LEVELS,
  PATTERNS,
  normalizeLevel,
  scalePattern,
} from './hapticPatterns.js'

test('system follows the OS; explicit choices win over it', () => {
  assert.equal(resolveMotion('system', true), 'reduced')
  assert.equal(resolveMotion('system', false), 'full')
  assert.equal(resolveMotion('lite', true), 'lite')
  assert.equal(resolveMotion('full', true), 'full')
  assert.equal(resolveMotion('reduced', false), 'reduced')
})

test('haptic strength scales pulses, not the gaps between them', () => {
  assert.equal(scalePattern(10, LEVELS.strong), 18)
  assert.deepEqual(scalePattern([10, 50, 16], 2), [20, 50, 32])
  assert.ok(scalePattern(PATTERNS.tick, LEVELS.light) >= 3) // never inaudible
  assert.ok(
    scalePattern(PATTERNS.select, LEVELS.light) <
      scalePattern(PATTERNS.select, LEVELS.strong)
  )
})

test('stored haptic setting: old values migrate, junk falls back', () => {
  assert.equal(normalizeLevel('on'), 'medium')
  assert.equal(normalizeLevel(null), 'medium')
  assert.equal(normalizeLevel('off'), 'off')
  assert.equal(normalizeLevel('strong'), 'strong')
  assert.equal(normalizeLevel('banana'), 'medium')
})

test('every haptic type has a pattern and an iOS tap count', () => {
  for (const type of Object.keys(PATTERNS)) assert.ok(type in IOS_TAPS, type)
})
