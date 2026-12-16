import { pluralize } from '../utils/plural.js'

// Pure helpers behind the month and trip/group summaries.

// "How much of what came in went out": fills with spending, capped at full.
export const spentShare = ({ income, expense }) =>
  income > 0
    ? Math.min(100, Math.round((expense / income) * 100))
    : expense > 0
      ? 100
      : 0

export const isOver = ({ income, expense }) =>
  income > 0 ? expense > income : expense > 0

export const netLabel = (net) => (net >= 0 ? 'Saved' : 'Overspent')

export const countLabel = (n) => pluralize(n, 'transaction')
