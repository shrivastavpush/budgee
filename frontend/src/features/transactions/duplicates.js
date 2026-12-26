// A new entry that matches one already saved (same name, amount and day) is probably
// a double tap or a repeated import. Checked against the rows loaded in the app, so
// it also works offline; the user can still add it.
const dayOf = (iso) => {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

const same = (a, b) =>
  String(a ?? '')
    .trim()
    .toLowerCase() ===
  String(b ?? '')
    .trim()
    .toLowerCase()

// `rows` are list rows ({ name, amount, date }); `entry` is the form's { name, amount, date }.
export const findDuplicate = (rows, entry) => {
  const amount = Number(entry.amount)
  if (!entry.name?.trim() || !Number.isFinite(amount) || !entry.date)
    return null
  return (
    rows.find(
      (r) =>
        Number(r.amount) === amount &&
        dayOf(r.date) === entry.date &&
        same(r.name ?? r.category ?? r.source, entry.name)
    ) ?? null
  )
}
