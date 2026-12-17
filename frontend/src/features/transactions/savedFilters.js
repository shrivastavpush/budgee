// Saved filters: a named combination of search, category, type, trip, amount range and
// sort that can be re-applied in one tap. Dates are left out on purpose (a saved
// "March" would be wrong next month). Kept on this device, per account.
export const MAX_SAVED = 8
const KEEP = ['type', 'q', 'category', 'groupId', 'min', 'max', 'sort']

// The part of the current filters worth saving, or null when there is none.
export const savable = (filters) => {
  const picked = {}
  for (const k of KEEP) {
    const v = filters[k]
    if (v === undefined || v === '' || v === null) continue
    if (k === 'sort' && v === 'newest') continue
    picked[k] = v
  }
  return Object.keys(picked).length ? picked : null
}

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
export const isSaved = (list, filters) => {
  const s = savable(filters)
  return Boolean(s) && list.some((f) => same(f.filters, s))
}

// A short readable name made from what is filtered.
export const labelOf = (f) => {
  const parts = [
    f.category,
    f.q && `“${f.q}”`,
    f.type && (f.type === 'income' ? 'Income' : 'Expenses'),
    f.min && f.max
      ? `₹${f.min}–${f.max}`
      : f.min
        ? `over ₹${f.min}`
        : f.max
          ? `under ₹${f.max}`
          : null,
    f.sort && f.sort !== 'newest' ? f.sort : null,
  ].filter(Boolean)
  const text = parts.join(' · ') || 'Saved filter'
  return text.length > 36 ? `${text.slice(0, 35)}…` : text
}

// Adds the current filters (no duplicates, newest first, capped); returns the new list.
export const addSaved = (list, filters, id = String(Date.now())) => {
  const picked = savable(filters)
  if (!picked || isSaved(list, filters)) return list
  return [{ id, name: labelOf(picked), filters: picked }, ...list].slice(
    0,
    MAX_SAVED
  )
}

export const removeSaved = (list, id) => list.filter((f) => f.id !== id)

// Parse what was stored; anything malformed is an empty list.
export const parseSaved = (raw) => {
  try {
    const list = JSON.parse(raw)
    return Array.isArray(list)
      ? list
          .filter(
            (f) => f && typeof f.id === 'string' && savable(f.filters ?? {})
          )
          .map((f) => ({
            id: f.id,
            name: labelOf(f.filters),
            filters: savable(f.filters),
          }))
          .slice(0, MAX_SAVED)
      : []
  } catch {
    return []
  }
}
