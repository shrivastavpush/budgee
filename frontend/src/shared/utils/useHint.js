import { useSyncExternalStore } from 'react'

// One-time tips: shown until the person dismisses them or does the thing they teach.
const storageKey = (name) => `budgee-hint-${name}`
const listeners = new Set()

const seen = (name) => {
  try {
    return localStorage.getItem(storageKey(name)) === '1'
  } catch {
    return true // storage blocked: never nag
  }
}

export const dismissHint = (name) => {
  if (seen(name)) return
  try {
    localStorage.setItem(storageKey(name), '1')
  } catch {
    /* storage blocked */
  }
  listeners.forEach((fn) => fn())
}

const subscribe = (fn) => {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

// true while the hint should still be shown
export const useHint = (name) =>
  !useSyncExternalStore(subscribe, () => seen(name))
