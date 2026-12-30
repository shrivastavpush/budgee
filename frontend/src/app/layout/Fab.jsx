import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { IconPayments, IconPlus, IconWallet } from '@/shared/utils/icons'
import { haptic } from '@/shared/motion'
import { useShell } from '@/app/shell/ShellContext.js'

// Pages with nothing to add.
const HIDDEN_ON = ['/settings', '/today'] // Today has its own keypad

// The floating + (bottom right, above the tab bar). It adds whatever the current
// screen is about: the page's own action if it registered one (a recurring rule, a
// category, a trip), else a transaction of the page's kind, tagged to the trip when
// on one. Holding it offers expense or income.
const Fab = ({ dock = true }) => {
  const { pathname } = useLocation()
  const { openQuickAdd, fabAction } = useShell()
  const [menu, setMenu] = useState(false)
  const press = useRef({ timer: 0, long: false })
  const menuRef = useRef(null)
  const fabRef = useRef(null)

  useEffect(() => {
    if (!menu) return
    const close = (e) => {
      if (!e.target.closest('[data-fab-menu],[data-fab]')) setMenu(false)
    }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [menu])

  // Keyboard: ArrowUp opens the menu and focuses its first item; Escape closes it
  // and returns focus to the button.
  useEffect(() => {
    if (menu && menuRef.current?.contains(document.activeElement) === false) {
      menuRef.current.querySelector('button')?.focus()
    }
  }, [menu])

  const onMenuKey = (e) => {
    const items = [...menuRef.current.querySelectorAll('button')]
    const i = items.indexOf(document.activeElement)
    if (e.key === 'Escape') {
      setMenu(false)
      fabRef.current?.focus()
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault()
      const step = e.key === 'ArrowUp' ? -1 : 1
      items[(i + step + items.length) % items.length].focus()
    }
  }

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
    <div
      className={
        dock
          ? 'fixed right-4 bottom-[calc(6.25rem+env(safe-area-inset-bottom))] z-40'
          : 'fixed right-4 bottom-[calc(1.25rem+env(safe-area-inset-bottom))] z-40'
      }
    >
      {menu && (
        <div
          ref={menuRef}
          id="fab-add-menu"
          data-fab-menu
          onKeyDown={onMenuKey}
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
              className="flex min-h-12 min-w-32 cursor-pointer items-center gap-2.5 rounded-full border border-border bg-card px-5 text-sm font-semibold shadow-float outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              <Icon aria-hidden="true" className="text-primary" /> {label}
            </button>
          ))}
        </div>
      )}
      <button
        ref={fabRef}
        data-fab
        data-no-haptic
        onKeyDown={(e) => {
          if (e.key === 'ArrowUp' && !fabAction) {
            e.preventDefault()
            setMenu(true)
          }
        }}
        type="button"
        aria-label={fabAction?.label ?? 'Add transaction'}
        aria-haspopup={fabAction ? undefined : 'menu'}
        aria-expanded={fabAction ? undefined : menu}
        aria-controls={fabAction || !menu ? undefined : 'fab-add-menu'}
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
