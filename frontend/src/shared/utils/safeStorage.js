// localStorage that never throws (private mode, blocked storage, quota): reads give
// null and writes are dropped, so a feature just forgets instead of crashing.
const run = (fn, fallback = null) => {
  try {
    return fn(globalThis.localStorage)
  } catch {
    return fallback
  }
}

export const storage = {
  get: (key) => run((s) => s.getItem(key)),
  set: (key, value) => run((s) => s.setItem(key, value)),
  remove: (key) => run((s) => s.removeItem(key)),
}
