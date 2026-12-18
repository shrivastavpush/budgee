// Values a link or the system share sheet can hand to the add form. Everything here
// comes from outside the app (a URL), so each field is checked and trimmed; anything
// invalid is dropped rather than filled in.
const MAX_AMOUNT = 1e9

const text = (v, max) => {
  const s = String(v ?? '')
    .replace(/\s+/g, ' ')
    .trim()
  return s ? s.slice(0, max) : undefined
}

const amountOf = (v) => {
  const n = Number(String(v ?? '').replace(/,/g, ''))
  return Number.isFinite(n) && n > 0 && n <= MAX_AMOUNT ? n : undefined
}

// "Paid Rs. 1,250.50 to ..." -> 1250.5 (first amount written with a rupee marker).
export const amountFromText = (s) =>
  amountOf(
    /(?:₹|rs\.?|inr)\s*(\d[\d,]*(?:\.\d{1,2})?)/i.exec(String(s ?? ''))?.[1]
  )

// ?add=expense&name=Chai&amount=20&note=...  or a share (?title=...&text=...).
export const parsePrefill = (params) => {
  const shared = text(params.get('title'), 200) ?? text(params.get('text'), 200)
  const prefill = {
    name: text(params.get('name'), 100),
    amount:
      amountOf(params.get('amount')) ??
      amountFromText(params.get('text')) ??
      amountFromText(params.get('title')),
    note: text(params.get('note'), 200) ?? shared,
  }
  return Object.fromEntries(Object.entries(prefill).filter(([, v]) => v))
}

// A share arrives as title/text (no `add`): treat it as a new expense.
export const isShare = (params) =>
  !params.has('add') && (params.has('title') || params.has('text'))
