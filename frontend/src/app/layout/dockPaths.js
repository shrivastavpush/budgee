// Primary tab destinations. Settings, Categories, group detail, etc. are secondary.
export const DOCK_PATHS = [
  '/dashboard',
  '/transactions',
  '/groups',
  '/recurring',
]
// Simple mode has three tabs, Settings among them.
export const SIMPLE_DOCK_PATHS = ['/today', '/transactions', '/settings']

export const isDockPath = (pathname, simple = false) =>
  (simple ? SIMPLE_DOCK_PATHS : DOCK_PATHS).includes(pathname)
