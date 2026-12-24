import { useEffect, useRef } from 'react'
import { titleForPath } from '@/app/layout/pageTitles.js'

// On client-side navigation: update the tab title and move focus to <main>, so screen
// readers announce the new page and keyboard users start at its top. Skips first load.
export const useRouteA11y = (pathname) => {
  const first = useRef(true)
  useEffect(() => {
    const title = titleForPath(pathname)
    document.title = title ? `${title} · Budgee` : 'Budgee'
    if (first.current) {
      first.current = false
      return
    }
    document.getElementById('main')?.focus({ preventScroll: true })
  }, [pathname])
}
