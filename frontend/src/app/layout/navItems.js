import { NAV_ITEMS } from '@/shared/utils/data'

// One list drives the sidebar (desktop) and the bottom tab bar (phones, installed app).
export const SIDEBAR_ITEMS = NAV_ITEMS

// Tab bar order puts the Add button in the middle: two tabs, +, two tabs.
const byId = Object.fromEntries(NAV_ITEMS.map((i) => [i.path, i]))
export const TAB_ITEMS = [
  byId['/dashboard'],
  byId['/transactions'],
  byId['/groups'],
  byId['/recurring'],
]

export const TITLES = {
  '/dashboard': 'Overview',
  '/transactions': 'Transactions',
  '/recurring': 'Recurring',
  '/groups': 'Trips & groups',
  '/categories': 'Categories',
  '/settings': 'Settings',
}
