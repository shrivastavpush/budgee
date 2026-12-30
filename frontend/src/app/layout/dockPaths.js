// Primary tab destinations. Settings, Categories, group detail, etc. are secondary.
export const DOCK_PATHS = [
  '/dashboard',
  '/transactions',
  '/groups',
  '/recurring',
]

export const isDockPath = (pathname) => DOCK_PATHS.includes(pathname)
