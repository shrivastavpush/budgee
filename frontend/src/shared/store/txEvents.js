// Tiny pub/sub for the offline outbox, budget alerts and the offline banner, which
// live outside the query cache. (Optimistic rows are patched into the cache directly.)
//   queued   { kind, id }  a transaction was saved on the device (no connection)
//   settled  { kind }      the server confirmed new transactions
//   outbox-sync-started/finished  the local offline queue is being flushed
const bus = new EventTarget()

export const emitTx = (type, detail) =>
  bus.dispatchEvent(new CustomEvent(type, { detail }))

export const onTx = (type, handler) => {
  const listener = (e) => handler(e.detail)
  bus.addEventListener(type, listener)
  return () => bus.removeEventListener(type, listener)
}
