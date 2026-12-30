import { useSyncExternalStore } from 'react'
import { storage } from '@/shared/utils/safeStorage.js'

// Simple mode: a calm "what can I spend today" home with History and Settings, and
// everything else tucked away. A per-device preference; turning it off brings the full
// app back exactly as it was.
const KEY = 'budgee-simple-mode'
const listeners = new Set()

export const isSimple = () => storage.get(KEY) === '1'

export const setSimple = (on) => {
  if (on) storage.set(KEY, '1')
  else storage.remove(KEY)
  listeners.forEach((fn) => fn())
}

const subscribe = (fn) => {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export const useSimpleMode = () => useSyncExternalStore(subscribe, isSimple)

// Where the app's home is in the current mode.
export const homePath = (simple) => (simple ? '/today' : '/dashboard')
