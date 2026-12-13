// Tiny pub/sub so the quick-add dialog (shell) and the list on the current page,
// which use separate hook instances, can share optimistic updates.
//   pending  { kind, item }      a transaction was added, server not confirmed yet
//   failed   { kind, id }        the server rejected it: drop the temporary row
//   settled  { kind }            the server confirmed it: pages should refetch
//   outbox-sync-started/finished  the local offline queue is being flushed
const bus = new EventTarget()

export const emitTx = (type, detail) =>
  bus.dispatchEvent(new CustomEvent(type, { detail }))

export const onTx = (type, handler) => {
  const listener = (e) => handler(e.detail)
  bus.addEventListener(type, listener)
  return () => bus.removeEventListener(type, listener)
}
