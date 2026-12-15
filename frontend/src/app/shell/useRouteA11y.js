import { useEffect, useRef } from 'react'

const TITLES = {
  dashboard: 'Dashboard',
  transactions: 'Transactions',
  expense: 'Expenses',
  income: 'Income',
  groups: 'Trips & groups',
  recurring: 'Recurring',
  categories: 'Categories',
  settings: 'Settings',
}

// On client-side navigation: update the tab title and move focus to <main>, so screen
// readers announce the new page and keyboard users start at its top. Skips first load.
export const useRouteA11y = (pathname) => {
  const first = useRef(true)
  useEffect(() => {
    const title = TITLES[pathname.split('/')[1]]
    document.title = title ? `${title} · Budgee` : 'Budgee'
    if (first.current) {
      first.current = false
      return
    }
    document.getElementById('main')?.focus({ preventScroll: true })
  }, [pathname])
}
