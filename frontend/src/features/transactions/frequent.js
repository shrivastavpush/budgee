// The (name, amount) pairs entered most often, for one-tap "Chai ₹20" chips. Works on
// the already-loaded first page, so it costs no request. Newest wins ties.
export const frequentEntries = (items, kind, limit = 4) => {
  const field = kind === 'income' ? 'source' : 'category'
  const counts = new Map()
  for (const t of items ?? []) {
    if (t.pending || t.type !== kind) continue
    const name = String(t[field] ?? t.name ?? '').trim()
    if (!name || !(t.amount > 0)) continue
    const key = `${name.toLowerCase()}|${t.amount}`
    const hit = counts.get(key)
    if (hit) hit.count += 1
    else counts.set(key, { name, amount: t.amount, count: 1 })
  }
  return [...counts.values()]
    .filter((e) => e.count >= 2)
    .sort((a, b) => b.count - a.count)
    .slice(0, limit)
    .map(({ name, amount }) => ({ name, amount }))
}
