import { useState } from 'react'
import { useDevice } from '@/app/device/DeviceContext'
import { dismissHint, useHint } from '@/shared/utils/useHint'
import {
  IconChevronLeft,
  IconChevronRight,
  IconDelete,
  IconEdit,
  IconWallet,
} from '@/shared/utils/icons'
import { formatTransactionDate } from '@/shared/utils/helper'
import EmptyState from './EmptyState'
import ItemIcon from './ItemIcon'
import SwipeRow from './SwipeRow'
import IconButton from './IconButton'
import Amount from './Amount'

// One transaction. Touch: swipe right to edit, left to delete (see SwipeRow).
// Desktop: hover buttons.
const Row = ({ item, onEdit, onDelete, entering, peek }) => {
  const interactive = Boolean(onEdit || onDelete) && !item.pending

  return (
    <SwipeRow
      entering={entering}
      peek={peek}
      onSwipe={() => dismissHint('swipe-rows')}
      disabled={!interactive}
      swipeRight={
        onEdit && {
          label: 'Edit',
          icon: IconEdit,
          tone: 'accent',
          onCommit: () => onEdit(item.raw),
        }
      }
      swipeLeft={
        onDelete && {
          label: 'Delete',
          icon: IconDelete,
          tone: 'danger',
          collapse: true,
          onCommit: () => onDelete(item.id),
        }
      }
    >
      {({ collapseThen }) => (
        <div className="group flex items-center gap-3 px-5 py-3 transition-colors hover:bg-muted/50">
          <ItemIcon name={item.title} icon={item.icon} />

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{item.title}</p>
            <p className="truncate text-xs text-muted-foreground">
              {item.pending
                ? item.queued
                  ? 'Waiting for connection…'
                  : 'Saving…'
                : formatTransactionDate(item.date, 'recent')}
              {!item.pending && item.note && ` · ${item.note}`}
            </p>
          </div>

          {interactive && (
            <div className="flex items-center gap-1 transition-opacity pointer-coarse:sr-only [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-focus-within:opacity-100 [@media(hover:hover)]:group-hover:opacity-100">
              {onEdit && (
                <IconButton
                  icon={IconEdit}
                  label={`Edit ${item.title}`}
                  onClick={() => onEdit(item.raw)}
                />
              )}
              {onDelete && (
                <IconButton
                  icon={IconDelete}
                  tone="danger"
                  label={`Delete ${item.title}`}
                  data-haptic="medium"
                  onClick={() => collapseThen(() => onDelete(item.id))}
                />
              )}
            </div>
          )}

          <Amount type={item.type} value={item.amount} />
        </div>
      )}
    </SwipeRow>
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

  const { isTouch } = useDevice()
  const hintOpen = useHint('swipe-rows')
  const showHint = isTouch && hintOpen && Boolean(onEdit || onDelete)

  if (!items?.length) {
    return (
      <EmptyState
        icon={IconWallet}
        title={emptyTitle}
        text={emptyText}
        action={emptyAction}
      />
    )
  }

  return (
    <>
      {showHint && (
        <div
          role="note"
          className="flex items-center gap-2 border-y border-border bg-accent-soft px-5 py-2.5 text-xs text-primary-strong first:border-t-0"
        >
          <IconChevronRight aria-hidden="true" className="shrink-0 text-base" />
          <span className="flex-1">Swipe right to edit, left to delete.</span>
          <IconChevronLeft aria-hidden="true" className="shrink-0 text-base" />
          <button
            type="button"
            onClick={() => dismissHint('swipe-rows')}
            className="ml-1 cursor-pointer rounded-full px-2.5 py-1 font-semibold outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
          >
            Got it
          </button>
        </div>
      )}
      <ul className="divide-y divide-border">
        {items.map((item, index) => (
          <Row
            key={item.id}
            item={item}
            onEdit={onEdit}
            onDelete={onDelete}
            entering={tracked.fresh.includes(item.id)}
            peek={showHint && index === 0}
          />
        ))}
      </ul>
    </>
  )
}

export default TransactionList
