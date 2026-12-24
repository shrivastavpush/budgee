export const TITLES = {
  '/dashboard': 'Overview',
  '/transactions': 'Transactions',
  '/recurring': 'Recurring',
  '/groups': 'Trips & groups',
  '/categories': 'Categories',
  '/settings': 'Settings',
}

export const titleForPath = (pathname) =>
  TITLES[pathname] ??
  (pathname.startsWith('/groups/') ? TITLES['/groups'] : undefined)
