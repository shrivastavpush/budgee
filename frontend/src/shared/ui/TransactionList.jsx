import { LuTrash2, TbEdit, LuWalletMinimal } from '@/shared/utils/icons'
import { formatTransactionDate } from '@/shared/utils/helper'
import { usePrivacy } from '@/shared/privacy/usePrivacy'
import { cn } from '@/shared/lib/utils'
import EmptyState from './EmptyState'

// Stable, pleasant colour per name for the initial-letter avatar.
const hueOf = (text = '') =>
  [...text].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7)

// items: [{ id, title, icon, date, amount, type: 'income' | 'expense' }]
const TransactionList = ({
  items,
  onEdit,
  onDelete,
  emptyTitle = 'Nothing here yet',
  emptyText,
  emptyAction,
}) => {
  const { money } = usePrivacy()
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
      {items.map((item) => {
        const isIncome = item.type === 'income'
        return (
          <li
            key={item.id}
            className="group flex items-center gap-3 px-5 py-3 transition-colors hover:bg-muted/50"
          >
            {item.icon ? (
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-muted">
                <img src={item.icon} alt="" className="size-6" />
              </span>
            ) : (
              <span
                aria-hidden="true"
                className="flex size-10 shrink-0 items-center justify-center rounded-xl text-sm font-bold"
                style={{
                  color: `hsl(${hueOf(item.title)} 60% 48%)`,
                  background: `color-mix(in srgb, hsl(${hueOf(item.title)} 70% 50%) 16%, var(--surface))`,
                }}
              >
                {(item.title || '?').charAt(0).toUpperCase()}
              </span>
            )}

            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{item.title}</p>
              <p className="text-xs text-muted-foreground">
                {formatTransactionDate(item.date, 'recent')}
              </p>
            </div>

            {(onEdit || onDelete) && (
              <div className="flex items-center gap-1 transition-opacity [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-focus-within:opacity-100 [@media(hover:hover)]:group-hover:opacity-100">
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
                    onClick={() => onDelete(item.id)}
                    className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-[var(--expense-soft)] hover:text-[var(--expense-color)]"
                  >
                    <LuTrash2 size={17} />
                  </button>
                )}
              </div>
            )}

            <p
              className={cn(
                'shrink-0 text-sm font-semibold tabular-nums',
                isIncome
                  ? 'text-[var(--income-color)]'
                  : 'text-[var(--expense-color)]'
              )}
            >
              {isIncome ? '+' : '−'}
              {money(item.amount)}
            </p>
          </li>
        )
      })}
    </ul>
  )
}

export default TransactionList
