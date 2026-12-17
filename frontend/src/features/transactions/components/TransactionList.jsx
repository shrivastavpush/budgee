import { useState } from 'react'
import { useDevice } from '@/app/device/DeviceContext'
import { dismissHint, useHint } from '@/shared/utils/useHint'
import { IconDelete, IconEdit, IconWallet } from '@/shared/utils/icons'
import { formatTransactionDate } from '@/shared/utils/helper'
import EmptyState from '@/shared/ui/EmptyState.jsx'
import ItemIcon from '@/shared/ui/ItemIcon.jsx'
import SwipeRow from '@/shared/ui/SwipeRow.jsx'
import IconButton from '@/shared/ui/IconButton.jsx'
import Amount from '@/shared/ui/Amount.jsx'
import { ROW, ROW_SUB, ROW_TITLE } from '@/shared/ui/rowStyle'
import SwipeHint from '@/shared/ui/SwipeHint.jsx'
import { useItemColor } from '@/shared/utils/itemColor'

// One transaction. Touch: swipe right to edit, left to delete (see SwipeRow).
// Desktop: hover buttons.
const Row = ({ item, onEdit, onDelete, entering, peek, selection }) => {
  const interactive =
    Boolean(onEdit || onDelete) && !item.pending && !selection?.on
  const tint = useItemColor(item.title, item.type)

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
        <div
          className={`group ${ROW} hover:bg-[color-mix(in_srgb,var(--tint)_9%,transparent)]`}
          style={{ '--tint': tint }}
        >
          {selection?.on && (
            <input
              type="checkbox"
              className="size-5 shrink-0 accent-[var(--accent)]"
              checked={selection.selected.has(item.id)}
              disabled={item.pending}
              onChange={() => selection.toggle(item)}
              aria-label={`Select ${item.title}`}
            />
          )}
          <ItemIcon name={item.title} icon={item.icon} type={item.type} />

          <div className="min-w-0 flex-1">
            <p className={ROW_TITLE}>{item.title}</p>
            <p className={ROW_SUB}>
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
// selection (optional): { on, selected: Set of ids, toggle(item) } for select mode.
const TransactionList = ({
  items,
  onEdit,
  onDelete,
  emptyTitle = 'Nothing here yet',
  emptyText,
  emptyAction,
  selection,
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
        <SwipeHint onDismiss={() => dismissHint('swipe-rows')}>
          Swipe right to edit, left to delete.
        </SwipeHint>
      )}
      <ul className="divide-y divide-border/60">
        {items.map((item, index) => (
          <Row
            key={item.id}
            item={item}
            onEdit={onEdit}
            onDelete={onDelete}
            selection={selection}
            entering={tracked.fresh.includes(item.id)}
            peek={showHint && index === 0}
          />
        ))}
      </ul>
    </>
  )
}

export default TransactionList
