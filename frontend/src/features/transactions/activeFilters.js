import { formatINRWhole } from '../../shared/utils/helper.js'

// "₹500–2,000", "over ₹500", "under ₹2,000", or null.
export const amountLabel = ({ min, max }) => {
  const lo =
    min !== undefined && min !== '' ? formatINRWhole(Number(min)) : null
  const hi =
    max !== undefined && max !== '' ? formatINRWhole(Number(max)) : null
  if (lo && hi) return `${lo}–${hi}`
  if (lo) return `over ${lo}`
  if (hi) return `under ${hi}`
  return null
}

// What is narrowing the list, as removable chips: [{ key, label, clear }] where `clear`
// is the patch that removes it. `tripName(id)` resolves a trip/group id to its name.
export const activeChips = (filters, tripName = () => null) => {
  const chips = []
  if (filters.q) {
    chips.push({ key: 'q', label: `“${filters.q}”`, clear: { q: '' } })
  }
  if (filters.category) {
    chips.push({
      key: 'category',
      label: filters.category,
      clear: { category: '' },
    })
  }
  if (filters.groupId) {
    chips.push({
      key: 'groupId',
      label: tripName(filters.groupId) ?? 'Trip or group',
      clear: { groupId: '' },
    })
  }
  const amount = amountLabel(filters)
  if (amount) {
    chips.push({ key: 'amount', label: amount, clear: { min: '', max: '' } })
  }
  return chips
}

// Why a typed amount range can't be applied, or null.
export const rangeProblem = (min, max) => {
  const lo = String(min ?? '').trim()
  const hi = String(max ?? '').trim()
  for (const [text, noun] of [
    [lo, 'minimum'],
    [hi, 'maximum'],
  ]) {
    if (!text) continue
    const n = Number(text)
    if (!Number.isFinite(n) || n < 0) return `Enter the ${noun} as 0 or more`
    if (n > 1e9) return `The ${noun} can't be more than ₹100 crore`
  }
  if (lo && hi && Number(lo) > Number(hi)) {
    return "The minimum can't be higher than the maximum"
  }
  return null
}
