import { LOCALE } from './locale.js'

// Every date the UI shows, in one place. (Transaction rows use formatTransactionDate.)
//   short       12 Mar            full         12 Mar 2026
//   month       March 2026        monthShort   Mar 2026
//   today       Wednesday, 16 December
const STYLES = {
  short: { day: 'numeric', month: 'short' },
  full: { day: 'numeric', month: 'short', year: 'numeric' },
  month: { month: 'long', year: 'numeric' },
  monthShort: { month: 'short', year: 'numeric' },
  today: { weekday: 'long', day: 'numeric', month: 'long' },
}

export const formatDate = (value = new Date(), style = 'short', extra) =>
  new Date(value).toLocaleDateString(LOCALE, { ...STYLES[style], ...extra })
