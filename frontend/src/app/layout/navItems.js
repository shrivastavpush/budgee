import { NAV_ITEMS } from '@/shared/utils/data'
import { IconPayments, IconSettings, IconWallet } from '@/shared/utils/icons'
import { DOCK_PATHS } from './dockPaths.js'

// One list drives the sidebar (desktop) and the bottom tab bar (phones, installed app).
export const SIDEBAR_ITEMS = NAV_ITEMS

// Tab bar order puts the Add button in the middle: two tabs, +, two tabs.
const byId = Object.fromEntries(NAV_ITEMS.map((i) => [i.path, i]))
export const TAB_ITEMS = DOCK_PATHS.map((path) => byId[path])

export { isDockPath } from './dockPaths.js'

// Simple mode: Today, History (the transactions list) and Settings.
const SIMPLE_ITEMS = [
  { id: 's1', label: 'Today', icon: IconWallet, path: '/today' },
  { id: 's2', label: 'History', icon: IconPayments, path: '/transactions' },
  { id: 's3', label: 'Settings', icon: IconSettings, path: '/settings' },
]
export const navItemsFor = (simple) => (simple ? SIMPLE_ITEMS : SIDEBAR_ITEMS)
export const tabItemsFor = (simple) => (simple ? SIMPLE_ITEMS : TAB_ITEMS)
