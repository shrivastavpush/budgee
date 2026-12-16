import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { IconPayments, IconPlus, IconWallet } from '@/shared/utils/icons'
import { haptic } from '@/shared/motion'
import { useShell } from '@/app/shell/ShellContext.js'

// Pages with nothing to add.
const HIDDEN_ON = ['/settings']

// The floating + (bottom right, above the tab bar). It adds whatever the current
// screen is about: the page's own action if it registered one (a recurring rule, a
// category, a trip), else a transaction of the page's kind, tagged to the trip when
// on one. Holding it offers expense or income.
const Fab = () => {
  const { pathname } = useLocation()
  const { openQuickAdd, fabAction } = useShell()
  const [menu, setMenu] = useState(false)
  const press = useRef({ timer: 0, long: false })

  useEffect(() => {
    if (!menu) return
    const close = (e) => {
      if (!e.target.closest('[data-fab-menu],[data-fab]')) setMenu(false)
    }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [menu])

  if (HIDDEN_ON.includes(pathname)) return null

  const startPress = () => {
    if (fabAction) return
    press.current.long = false
    clearTimeout(press.current.timer)
    press.current.timer = setTimeout(() => {
      press.current.long = true
      haptic('medium')
      setMenu(true)
    }, 420)
  }
  const endPress = () => clearTimeout(press.current.timer)

  const choose = (type) => {
    setMenu(false)
    openQuickAdd(type)
  }

  return (
    <div className="fixed right-4 bottom-[calc(6.25rem+env(safe-area-inset-bottom))] z-40">
      {menu && (
        <div
          data-fab-menu
          role="menu"
          aria-label="Add"
          className="absolute right-0 bottom-[4.5rem] flex origin-bottom-right flex-col items-end gap-2"
          style={{ animation: 'menu-in 360ms var(--spring-soft) both' }}
        >
          {[
            ['expense', 'Expense', IconPayments],
            ['income', 'Income', IconWallet],
          ].map(([type, label, Icon]) => (
            <button
              key={type}
              type="button"
              role="menuitem"
              data-haptic="light"
              onClick={() => choose(type)}
              className="flex min-h-12 min-w-32 cursor-pointer items-center gap-2.5 rounded-full border border-border bg-card px-5 text-sm font-semibold shadow-float outline-none"
            >
              <Icon aria-hidden="true" className="text-primary" /> {label}
            </button>
          ))}
        </div>
      )}
      <button
        data-fab
        data-no-haptic
        type="button"
        aria-label={fabAction?.label ?? 'Add transaction'}
        aria-haspopup={fabAction ? undefined : 'menu'}
        aria-expanded={fabAction ? undefined : menu}
        onPointerDown={startPress}
        onPointerUp={endPress}
        onPointerLeave={endPress}
        onPointerCancel={endPress}
        onContextMenu={(e) => e.preventDefault()}
        onClick={() => {
          if (press.current.long) {
            press.current.long = false // the hold already opened the menu
            return
          }
          setMenu(false)
          haptic('light')
          if (fabAction) fabAction.onClick()
          else openQuickAdd()
        }}
        className="flex size-14 cursor-pointer items-center justify-center rounded-full bg-primary text-2xl text-primary-foreground shadow-accent outline-none select-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <IconPlus
          aria-hidden="true"
          className="transition-transform duration-300 ease-[var(--spring-soft)]"
          style={{ transform: menu ? 'rotate(45deg)' : undefined }}
        />
      </button>
    </div>
  )
}

export default Fab
