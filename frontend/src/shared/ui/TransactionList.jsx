import { LuTrash2, TbEdit, LuWalletMinimal } from '@/shared/utils/icons'
import { formatTransactionDate } from '@/shared/utils/helper'
import Money from './Money'
import { cn } from '@/shared/lib/utils'
import EmptyState from './EmptyState'
import ItemIcon from './ItemIcon'

// items: [{ id, title, icon, date, amount, type: 'income' | 'expense' }]
const TransactionList = ({
  items,
  onEdit,
  onDelete,
  emptyTitle = 'Nothing here yet',
  emptyText,
  emptyAction,
}) => {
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
            data-row
            key={item.id}
            className="group flex items-center gap-3 px-5 py-3 transition-colors hover:bg-muted/50"
          >
            <ItemIcon name={item.title} icon={item.icon} />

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
                    className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground pointer-coarse:p-3"
                  >
                    <TbEdit size={17} />
                  </button>
                )}
                {onDelete && (
                  <button
                    type="button"
                    aria-label={`Delete ${item.title}`}
                    onClick={() => onDelete(item.id)}
                    className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-[var(--expense-soft)] hover:text-[var(--expense-color)] pointer-coarse:p-3"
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
          </li>
        )
      })}
    </ul>
  )
}

export default TransactionList
