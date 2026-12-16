// Pure helpers for trips and groups (no app imports, so they are unit-tested).
import { toRow } from '../transactions/rows.js'
import { formatDate } from '../../shared/utils/dateFormat.js'

const short = (d) => formatDate(d, 'short')

// "12 Mar – 18 Mar", "12 Mar" (one day), "From 12 Mar", "Until 18 Mar" or ''.
export const formatRange = (start, end) => {
  if (start && end) {
    return short(start) === short(end)
      ? short(start)
      : `${short(start)} – ${short(end)}`
  }
  if (start) return `From ${short(start)}`
  if (end) return `Until ${short(end)}`
  return ''
}

// "Trip · 12 Mar – 18 Mar" / "Group" / "Trip".
export const groupSubtitle = (group) =>
  [
    group.kind === 'trip' ? 'Trip' : 'Group',
    formatRange(group.startDate, group.endDate),
  ]
    .filter(Boolean)
    .join(' · ')

// Each item's share of the total, as whole percents (0 when the total is 0).
export const withShares = (rows, total) =>
  rows.map((r) => ({
    ...r,
    share: total > 0 ? Math.round((r.amount / total) * 100) : 0,
  }))

// Income and expense rows of a group, newest first, shaped for TransactionList.
export const mergeTransactions = (expenses, incomes) =>
  [
    ...expenses.map((t) => toRow(t, 'expense')),
    ...incomes.map((t) => toRow(t, 'income')),
  ].sort((a, b) => new Date(b.date) - new Date(a.date))
