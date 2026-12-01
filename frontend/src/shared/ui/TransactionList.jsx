import { useRef, useState } from 'react'
import { LuTrash2, TbEdit, LuWalletMinimal } from '@/shared/utils/icons'
import { formatTransactionDate } from '@/shared/utils/helper'
import { haptic } from '@/shared/utils/haptics'
import Money from './Money'
import { cn } from '@/shared/lib/utils'
import EmptyState from './EmptyState'
import ItemIcon from './ItemIcon'

const COMMIT_DISTANCE = 88
const COMMIT_VELOCITY = 0.55 // px per ms
const LEAVE_MS = 240

// One row. Touch: drag left to delete, right to edit (with haptics). Desktop:
// hover buttons. Rows collapse smoothly when removed.
const Row = ({ item, onEdit, onDelete, entering }) => {
  const inner = useRef(null)
  const drag = useRef(null)
  const [leaving, setLeaving] = useState(false)
  const isIncome = item.type === 'income'
  const canSwipe = Boolean(onEdit || onDelete) && !item.pending

  // Moves the row and drives the action strips behind it (--r / --l are how far each
  // side is revealed, --swipe is 0..1 progress toward the commit distance).
  const setX = (x, animate) => {
    const el = inner.current
    if (!el) return
    el.style.transition = animate
      ? 'transform 300ms cubic-bezier(0.32, 0.72, 0, 1)'
      : 'none'
    el.style.transform = x ? `translateX(${x}px)` : ''
    const box = el.parentElement
    box.dataset.anim = animate ? '1' : ''
    box.style.setProperty('--r', `${Math.max(x, 0)}px`)
    box.style.setProperty('--l', `${Math.max(-x, 0)}px`)
    box.style.setProperty(
      '--swipe',
      String(Math.min(Math.abs(x) / COMMIT_DISTANCE, 1))
    )
    box.dataset.armed = Math.abs(x) >= COMMIT_DISTANCE ? '1' : ''
  }

  const remove = () => {
    setLeaving(true)
    setTimeout(() => onDelete(item.id), LEAVE_MS)
  }

  const swipe = canSwipe
    ? {
        onPointerDown: (e) => {
          if (e.pointerType === 'mouse') return
          drag.current = {
            x: e.clientX,
            y: e.clientY,
            t: performance.now(),
            v: 0,
            dx: 0,
            on: false,
            armed: false,
          }
        },
        onPointerMove: (e) => {
          const d = drag.current
          if (!d) return
          const dx = e.clientX - d.x
          if (!d.on) {
            if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(e.clientY - d.y)) {
              d.on = true
              e.currentTarget.setPointerCapture(e.pointerId)
              haptic('tick')
            } else return
          }
          // Only directions that have an action.
          const allowed = dx < 0 ? Boolean(onDelete) : Boolean(onEdit)
          const next = allowed ? dx : dx * 0.15
          const now = performance.now()
          d.v = (next - d.dx) / Math.max(now - d.t, 1)
          d.dx = next
          d.t = now
          // Resistance past the commit point.
          const over = Math.abs(next) - COMMIT_DISTANCE
          const shown =
            over > 0 ? Math.sign(next) * (COMMIT_DISTANCE + over * 0.35) : next
          setX(shown, false)
          const armed = allowed && Math.abs(next) >= COMMIT_DISTANCE
          if (armed && !d.armed) haptic('select')
          d.armed = armed
        },
        onPointerUp: () => {
          const d = drag.current
          drag.current = null
          if (!d?.on) return
          const flick =
            performance.now() - d.t < 80 &&
            Math.abs(d.v) > COMMIT_VELOCITY &&
            Math.abs(d.dx) > 24
          const commit = d.armed || (flick && (d.dx < 0 ? onDelete : onEdit))
          if (commit && d.dx < 0 && onDelete) {
            haptic('medium')
            setX(-window.innerWidth, true)
            remove()
          } else if (commit && d.dx > 0 && onEdit) {
            haptic('light')
            setX(0, true)
            onEdit(item.raw)
          } else {
            setX(0, true)
          }
        },
        onPointerCancel: () => {
          drag.current = null
          setX(0, true)
        },
      }
    : {}

  return (
    <li
      data-row
      data-leaving={leaving || undefined}
      data-entering={entering || undefined}
      className="tx-row"
    >
      <div className="relative overflow-hidden">
        {canSwipe && (
          <>
            {onEdit && (
              <div aria-hidden="true" className="tx-strip tx-strip-edit">
                <TbEdit size={20} /> <span>Edit</span>
              </div>
            )}
            {onDelete && (
              <div aria-hidden="true" className="tx-strip tx-strip-delete">
                <LuTrash2 size={20} /> <span>Delete</span>
              </div>
            )}
          </>
        )}
        <div
          ref={inner}
          {...swipe}
          // pan-y: vertical scrolling stays native, horizontal drags reach us.
          style={{ touchAction: canSwipe ? 'pan-y' : undefined }}
          className="group relative flex items-center gap-3 bg-card px-5 py-3 transition-colors hover:bg-muted/50"
        >
          <ItemIcon name={item.title} icon={item.icon} />

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{item.title}</p>
            <p className="text-xs text-muted-foreground">
              {item.pending
                ? item.queued
                  ? 'Waiting for connection…'
                  : 'Saving…'
                : formatTransactionDate(item.date, 'recent')}
            </p>
          </div>

          {canSwipe && (
            <div className="flex items-center gap-1 transition-opacity pointer-coarse:sr-only [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-focus-within:opacity-100 [@media(hover:hover)]:group-hover:opacity-100">
              {onEdit && (
                <button
                  type="button"
                  aria-label={`Edit ${item.title}`}
                  onClick={() => onEdit(item.raw)}
                  className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <TbEdit size={17} />
                </button>
              )}
              {onDelete && (
                <button
                  type="button"
                  aria-label={`Delete ${item.title}`}
                  onClick={remove}
                  className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-[var(--expense-soft)] hover:text-[var(--expense-color)]"
                >
                  <LuTrash2 size={17} />
                </button>
              )}
            </div>
          )}

          <p
            className={cn(
              'shrink-0 text-sm font-semibold',
              isIncome
                ? 'text-[var(--income-color)]'
                : 'text-[var(--expense-color)]'
            )}
          >
            {isIncome ? '+' : '−'}
            <Money value={item.amount} plain />
          </p>
        </div>
      </div>
    </li>
  )
}

// items: [{ id, title, icon, date, amount, type: 'income' | 'expense', pending? }]
const TransactionList = ({
  items,
  onEdit,
  onDelete,
  emptyTitle = 'Nothing here yet',
  emptyText,
  emptyAction,
}) => {
  // Rows that appear after the list is already on screen (a new transaction) grow in;
  // the first paint and whole-page swaps (pagination, filters) just fade.
  const [tracked, setTracked] = useState(() => ({
    src: items,
    ids: new Set(items?.map((i) => i.id)),
    fresh: [],
  }))
  // Derived during render (React's sanctioned "adjust state on prop change").
  if (tracked.src !== items) {
    const fresh = (items ?? [])
      .map((i) => i.id)
      .filter((id) => !tracked.ids.has(id))
    setTracked({
      src: items,
      ids: new Set(items?.map((i) => i.id)),
      fresh: fresh.length <= 2 ? fresh : [],
    })
  }

  if (!items?.length) {
    return (
      <EmptyState
        icon={LuWalletMinimal}
        title={emptyTitle}
        text={emptyText}
        action={emptyAction}
      />
    )
  }

  return (
    <ul className="divide-y divide-border">
      {items.map((item) => (
        <Row
          key={item.id}
          item={item}
          onEdit={onEdit}
          onDelete={onDelete}
          entering={tracked.fresh.includes(item.id)}
        />
      ))}
    </ul>
  )
}

export default TransactionList
