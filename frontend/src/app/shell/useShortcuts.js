import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useDevice } from '@/app/device/DeviceContext.js'

const GO = {
  d: '/dashboard',
  t: '/transactions',
  e: '/transactions?type=expense',
  i: '/transactions?type=income',
  g: '/groups',
  r: '/recurring',
}
const GO_WINDOW_MS = 1000

const typing = (el) =>
  el instanceof Element &&
  (el.closest('input,textarea,select,[contenteditable="true"]') ||
    el.closest('[role="dialog"],[role="menu"]'))

// Desktop keyboard shortcuts (not on touch screens):
//   N  add a transaction     /  search the list     G then D / T / E / I / G / R  go to a page
export const useShortcuts = (openQuickAdd) => {
  const { isTouch } = useDevice()
  const navigate = useNavigate()

  useEffect(() => {
    if (isTouch) return
    let goUntil = 0
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || typing(e.target)) return
      const key = e.key.toLowerCase()
      if (Date.now() < goUntil && GO[key]) {
        e.preventDefault()
        goUntil = 0
        navigate(GO[key], { viewTransition: true })
      } else if (key === 'g') {
        goUntil = Date.now() + GO_WINDOW_MS
      } else if (key === 'n') {
        e.preventDefault()
        openQuickAdd()
      } else if (key === '/') {
        const search = document.querySelector('input[type="search"]')
        if (search) {
          e.preventDefault()
          search.focus()
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [isTouch, navigate, openQuickAdd])
}
