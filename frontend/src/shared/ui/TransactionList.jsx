import { useState } from 'react'
import { LuTrash2, TbEdit, LuWalletMinimal } from '@/shared/utils/icons'
import { formatTransactionDate } from '@/shared/utils/helper'
import Money from './Money'
import { cn } from '@/shared/lib/utils'
import EmptyState from './EmptyState'
import ItemIcon from './ItemIcon'
import SwipeRow from './SwipeRow'

// One transaction. Touch: swipe right to edit, left to delete (see SwipeRow).
// Desktop: hover buttons.
const Row = ({ item, onEdit, onDelete, entering }) => {
  const isIncome = item.type === 'income'
  const interactive = Boolean(onEdit || onDelete) && !item.pending

  return (
    <SwipeRow
      entering={entering}
      disabled={!interactive}
      swipeRight={
        onEdit && {
          label: 'Edit',
          icon: TbEdit,
          tone: 'accent',
          onCommit: () => onEdit(item.raw),
        }
      }
      swipeLeft={
        onDelete && {
          label: 'Delete',
          icon: LuTrash2,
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
            <p className="text-xs text-muted-foreground">
              {item.pending
                ? item.queued
                  ? 'Waiting for connection…'
                  : 'Saving…'
                : formatTransactionDate(item.date, 'recent')}
            </p>
          </div>

          {interactive && (
            <div className="flex items-center gap-1 transition-opacity pointer-coarse:sr-only [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-focus-within:opacity-100 [@media(hover:hover)]:group-hover:opacity-100">
              {onEdit && (
                <button
                  type="button"
                  aria-label={`Edit ${item.title}`}
                  onClick={() => onEdit(item.raw)}
                  className="rounded-control p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <TbEdit size={17} />
                </button>
              )}
              {onDelete && (
                <button
                  type="button"
                  aria-label={`Delete ${item.title}`}
                  onClick={() => collapseThen(() => onDelete(item.id))}
                  className="rounded-control p-2 text-muted-foreground transition-colors hover:bg-[var(--expense-soft)] hover:text-[var(--expense-color)]"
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
