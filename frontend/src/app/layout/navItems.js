import { NAV_ITEMS } from '@/shared/utils/data'
import { DOCK_PATHS } from './dockPaths.js'

// One list drives the sidebar (desktop) and the bottom tab bar (phones, installed app).
export const SIDEBAR_ITEMS = NAV_ITEMS

// Tab bar order puts the Add button in the middle: two tabs, +, two tabs.
const byId = Object.fromEntries(NAV_ITEMS.map((i) => [i.path, i]))
export const TAB_ITEMS = DOCK_PATHS.map((path) => byId[path])

export { isDockPath } from './dockPaths.js'
