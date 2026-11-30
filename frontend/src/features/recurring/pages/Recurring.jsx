import { useEffect, useMemo, useState } from 'react'
import {
  LuPause,
  LuPlay,
  LuPlus,
  LuRepeat,
  LuTrash2,
  LuTrendingDown,
  LuTrendingUp,
  TbEdit,
} from '@/shared/utils/icons'
import { formatTransactionDate } from '@/shared/utils/helper'
import Money from '@/shared/ui/Money'
import Modal from '@/shared/ui/Modal'
import DeleteAlert from '@/shared/ui/DeleteAlert'
import EmptyState from '@/shared/ui/EmptyState'
import PageHeader from '@/shared/ui/PageHeader'
import StatCard from '@/shared/ui/StatCard'
import { Badge } from '@/shared/ui/primitives/badge'
import { Button } from '@/shared/ui/primitives/button'
import { Skeleton } from '@/shared/ui/primitives/skeleton'
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/ui/primitives/card'
import { cn } from '@/shared/lib/utils'
import { useRecurring } from '../hooks/useRecurring'
import RecurringForm from '../components/RecurringForm'

const FREQ_LABEL = { weekly: 'Weekly', monthly: 'Monthly', yearly: 'Yearly' }
const PER_MONTH = { weekly: 52 / 12, monthly: 1, yearly: 1 / 12 }

const hueOf = (text = '') =>
  [...text].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7)

const Row = ({ item, onToggle, onEdit, onDelete }) => {
  const isIncome = item.type === 'income'
  const act =
    'rounded-lg p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground pointer-coarse:p-3'
  return (
    <li className="group flex items-center gap-3 px-5 py-3 transition-colors hover:bg-muted/50">
      {item.icon ? (
        <span
          className={cn(
            'flex size-10 shrink-0 items-center justify-center rounded-xl bg-muted',
            !item.active && 'opacity-50 grayscale'
          )}
        >
          <img src={item.icon} alt="" className="size-6" />
        </span>
      ) : (
        <span
          aria-hidden="true"
          className={cn(
            'avatar-initial flex size-10 shrink-0 items-center justify-center rounded-xl text-sm font-bold',
            !item.active && 'opacity-50 grayscale'
          )}
          style={{ '--h': hueOf(item.name) }}
        >
          {item.name.charAt(0).toUpperCase()}
        </span>
      )}

      <div className="min-w-0 flex-1">
        <p
          className={cn(
            'flex items-center gap-2 truncate text-sm font-medium',
            !item.active && 'text-muted-foreground'
          )}
        >
          {item.name}
          <Badge variant={isIncome ? 'income' : 'expense'}>
            {isIncome ? 'Income' : 'Expense'}
          </Badge>
        </p>
        <p className="text-xs text-muted-foreground">
          {FREQ_LABEL[item.frequency]} ·{' '}
          {item.active
            ? `next ${formatTransactionDate(item.nextRunAt, 'recent')}`
            : 'paused'}
          {item.endDate &&
            ` · until ${formatTransactionDate(item.endDate, 'recent')}`}
        </p>
      </div>

      <div className="flex items-center gap-1 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-focus-within:opacity-100 [@media(hover:hover)]:group-hover:opacity-100">
        <button
          type="button"
          className={act}
          aria-label={`${item.active ? 'Pause' : 'Resume'} ${item.name}`}
          onClick={() => onToggle(item)}
        >
          {item.active ? <LuPause size={17} /> : <LuPlay size={17} />}
        </button>
        <button
          type="button"
          className={act}
          aria-label={`Edit ${item.name}`}
          onClick={() => onEdit(item)}
        >
          <TbEdit size={17} />
        </button>
        <button
          type="button"
          className={cn(
            act,
            'hover:bg-[var(--expense-soft)] hover:text-[var(--expense-color)]'
          )}
          aria-label={`Delete ${item.name}`}
          onClick={() => onDelete(item)}
        >
          <LuTrash2 size={17} />
        </button>
      </div>

      <p
        className={cn(
          'shrink-0 text-sm font-semibold',
          !item.active
            ? 'text-muted-foreground'
            : isIncome
              ? 'text-[var(--income-color)]'
              : 'text-[var(--expense-color)]'
        )}
      >
        {isIncome ? '+' : '−'}
        <Money value={item.amount} plain />
      </p>
    </li>
  )
}

const Recurring = () => {
  const { items, loading, fetchItems, create, update, remove } = useRecurring()
  const [dialog, setDialog] = useState(null) // null | { item? }
  const [deleting, setDeleting] = useState(null)

  useEffect(() => {
    fetchItems()
  }, [fetchItems])

  // What the active rules add up to in a typical month.
  const monthly = useMemo(() => {
    const total = (type) =>
      items
        .filter((i) => i.active && i.type === type)
        .reduce((t, i) => t + i.amount * PER_MONTH[i.frequency], 0)
    return { income: total('income'), expense: total('expense') }
  }, [items])

  const active = items.filter((i) => i.active)
  const paused = items.filter((i) => !i.active)

  const save = async (values) => {
    const ok = dialog?.item
      ? await update(dialog.item.id, values)
      : await create(values)
    if (ok) setDialog(null)
  }

  const toggle = (item) =>
    update(
      item.id,
      { active: !item.active },
      item.active ? 'Paused' : 'Resumed'
    )

  const list = (rows) => (
    <ul className="divide-y divide-border">
      {rows.map((item) => (
        <Row
          key={item.id}
          item={item}
          onToggle={toggle}
          onEdit={(i) => setDialog({ item: i })}
          onDelete={setDeleting}
        />
      ))}
    </ul>
  )

  return (
    <div className="space-y-6">
      <PageHeader
        title="Recurring"
        description="Salary, rent and subscriptions, added for you on schedule."
        actions={
          <Button size="sm" onClick={() => setDialog({})}>
            <LuPlus aria-hidden="true" /> New recurring
          </Button>
        }
      />

      {loading ? (
        <Skeleton className="h-72" />
      ) : items.length === 0 ? (
        <Card data-card>
          <EmptyState
            icon={LuRepeat}
            title="Nothing scheduled yet"
            text="Add your salary, rent or a subscription once and Budgee records it every time it's due."
            action={
              <Button size="sm" onClick={() => setDialog({})}>
                <LuPlus aria-hidden="true" /> New recurring
              </Button>
            }
          />
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
            <StatCard
              icon={LuTrendingUp}
              tone="income"
              label="Income per month"
              value={<Money value={monthly.income} />}
            />
            <StatCard
              icon={LuTrendingDown}
              tone="expense"
              label="Expenses per month"
              value={<Money value={monthly.expense} />}
            />
            <StatCard
              icon={LuRepeat}
              label="Active"
              className="col-span-2 lg:col-span-1"
              value={String(active.length)}
              hint={paused.length ? `${paused.length} paused` : undefined}
            />
          </div>

          <Card data-card className="overflow-hidden">
            <CardHeader className="pb-3">
              <div>
                <CardTitle>Scheduled</CardTitle>
                <CardDescription>Soonest first</CardDescription>
              </div>
            </CardHeader>
            {active.length ? (
              list(active)
            ) : (
              <p className="px-5 pb-5 text-sm text-muted-foreground">
                Everything is paused.
              </p>
            )}
            {paused.length > 0 && (
              <>
                <p className="border-t border-border px-5 py-3 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  Paused
                </p>
                {list(paused)}
              </>
            )}
          </Card>
        </>
      )}

      <Modal
        isOpen={dialog !== null}
        onClose={() => setDialog(null)}
        title={dialog?.item ? 'Edit recurring' : 'New recurring'}
        description="Starts on the date you pick and repeats until you pause or end it."
      >
        {dialog && (
          <RecurringForm
            key={dialog.item?.id ?? 'new'}
            initial={dialog.item}
            onSubmit={save}
          />
        )}
      </Modal>

      <Modal
        isOpen={deleting !== null}
        onClose={() => setDeleting(null)}
        title="Delete recurring"
      >
        <DeleteAlert
          message={`Stop "${deleting?.name}"? Transactions it already created stay in your history.`}
          onDelete={async () => {
            if (await remove(deleting.id)) setDeleting(null)
          }}
          onCancel={() => setDeleting(null)}
        />
      </Modal>
    </div>
  )
}

export default Recurring
