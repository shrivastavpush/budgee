import { useEffect, useMemo, useState } from 'react'
import {
  LuPause,
  LuPlay,
  LuPlus,
  LuRepeat,
  LuSearch,
  LuTrash2,
  LuX,
  TbEdit,
} from '@/shared/utils/icons'
import { formatTransactionDate } from '@/shared/utils/helper'
import Money from '@/shared/ui/Money'
import Modal from '@/shared/ui/Modal'
import DeleteAlert from '@/shared/ui/DeleteAlert'
import EmptyState from '@/shared/ui/EmptyState'
import ErrorState from '@/shared/ui/ErrorState'
import { errorMessage } from '@/shared/utils/errorMessage'
import ItemIcon from '@/shared/ui/ItemIcon'
import SwipeRow from '@/shared/ui/SwipeRow'
import IconButton from '@/shared/ui/IconButton'
import Amount from '@/shared/ui/Amount'
import { useDevice } from '@/app/device/DeviceContext'
import PageHeader from '@/shared/ui/PageHeader'
import { Badge } from '@/shared/ui/primitives/badge'
import { Button } from '@/shared/ui/primitives/button'
import { ChartCardSkeleton, ListCardSkeleton } from '@/shared/ui/skeletons'
import { Input } from '@/shared/ui/primitives/input'
import { Select } from '@/shared/ui/primitives/select'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/ui/primitives/card'
import { cn } from '@/shared/lib/utils'
import { useRecurring } from '../hooks/useRecurring'
import RecurringForm from '../components/RecurringForm'

const FREQ_LABEL = {
  daily: 'Daily',
  weekly: 'Weekly',
  monthly: 'Monthly',
  yearly: 'Yearly',
}
const PER_MONTH = {
  daily: 365 / 12,
  weekly: 52 / 12,
  monthly: 1,
  yearly: 1 / 12,
}

// One rule. Phones and the installed app: a calm two-line row (no inline buttons, no
// type badge): tap to edit, swipe right to pause/resume, swipe left to delete.
// Desktop: hover buttons.
const Row = ({ item, onToggle, onEdit, onDelete }) => {
  const { isTouch } = useDevice()
  const isIncome = item.type === 'income'
  return (
    <SwipeRow
      swipeRight={{
        label: item.active ? 'Pause' : 'Resume',
        icon: item.active ? LuPause : LuPlay,
        tone: 'warn',
        onCommit: () => onToggle(item),
      }}
      swipeLeft={{
        label: 'Delete',
        icon: LuTrash2,
        tone: 'danger',
        onCommit: () => onDelete(item), // confirms first, so the row stays put
      }}
    >
      <div
        onClick={isTouch ? () => onEdit(item) : undefined}
        className={cn(
          'group flex items-center gap-3 px-5 py-3.5 transition-colors hover:bg-muted/50',
          isTouch && 'cursor-pointer active:bg-muted/60'
        )}
      >
        <ItemIcon name={item.name} icon={item.icon} muted={!item.active} />

        <div className="min-w-0 flex-1">
          <p
            className={cn(
              'flex items-center gap-2 text-sm font-medium',
              !item.active && 'text-muted-foreground'
            )}
          >
            <span className="truncate">{item.name}</span>
            <Badge
              variant={isIncome ? 'income' : 'expense'}
              className="hidden sm:inline-flex"
            >
              {isIncome ? 'Income' : 'Expense'}
            </Badge>
          </p>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground">
            <span className="rounded-full bg-muted px-2 py-0.5 font-medium text-foreground/80">
              {FREQ_LABEL[item.frequency]}
            </span>
            {item.active ? (
              <span>
                Next {formatTransactionDate(item.nextRunAt, 'recent')}
              </span>
            ) : (
              <span className="font-medium text-[var(--warn-color)]">
                Paused
              </span>
            )}
          </p>
        </div>

        {/* Desktop only: touch screens use tap and swipe instead. */}
        {!isTouch && (
          <div className="flex items-center gap-1 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-focus-within:opacity-100 [@media(hover:hover)]:group-hover:opacity-100">
            <IconButton
              icon={item.active ? LuPause : LuPlay}
              label={`${item.active ? 'Pause' : 'Resume'} ${item.name}`}
              onClick={() => onToggle(item)}
            />
            <IconButton
              icon={TbEdit}
              label={`Edit ${item.name}`}
              onClick={() => onEdit(item)}
            />
            <IconButton
              icon={LuTrash2}
              tone="danger"
              label={`Delete ${item.name}`}
              onClick={() => onDelete(item)}
            />
          </div>
        )}

        <Amount type={item.type} value={item.amount} muted={!item.active} />
      </div>
    </SwipeRow>
  )
}

const Recurring = () => {
  const { items, loading, error, fetchItems, create, update, remove } =
    useRecurring()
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

  const [query, setQuery] = useState('')
  const [view, setView] = useState('all') // all | income | expense | paused

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return items.filter(
      (i) =>
        (!q || i.name.toLowerCase().includes(q)) &&
        (view === 'all' || (view === 'paused' ? !i.active : i.type === view))
    )
  }, [items, query, view])
  const active = visible.filter((i) => i.active)
  const paused = visible.filter((i) => !i.active)
  const pausedTotal = items.filter((i) => !i.active).length
  const filtering = query.trim() !== '' || view !== 'all'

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

  const net = monthly.income - monthly.expense

  return (
    <div className="space-y-6 lg:space-y-8">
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
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start lg:gap-8">
          <div className="lg:col-span-5">
            <ChartCardSkeleton title="Per month" description="Active rules" />
          </div>
          <div className="lg:col-span-7">
            <ListCardSkeleton
              title="All recurring"
              description="Soonest first"
            />
          </div>
        </div>
      ) : error && items.length === 0 ? (
        <Card data-card>
          <ErrorState
            title="Couldn't load recurring items"
            text={errorMessage(error)}
            onRetry={fetchItems}
          />
        </Card>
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
        // Same shape as Income and Expense: summary on the left, list on the right.
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start lg:gap-8">
          <div className="lg:sticky lg:top-24 lg:col-span-5">
            <Card data-card>
              <CardHeader>
                <div>
                  <CardDescription>
                    Net per month, from active rules
                  </CardDescription>
                  <p className="mt-1 text-3xl font-semibold tracking-tight">
                    <Money value={net} />
                  </p>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                {[
                  ['Income', monthly.income, 'text-[var(--income-color)]'],
                  ['Expenses', monthly.expense, 'text-[var(--expense-color)]'],
                ].map(([label, value, tone]) => (
                  <div
                    key={label}
                    className="flex items-baseline justify-between text-sm"
                  >
                    <span className="text-muted-foreground">{label}</span>
                    <span className={cn('font-semibold', tone)}>
                      <Money value={value} plain />
                    </span>
                  </div>
                ))}
                <div className="flex items-baseline justify-between border-t border-border pt-3 text-sm">
                  <span className="text-muted-foreground">Rules</span>
                  <span className="font-medium">
                    {items.length - pausedTotal} active
                    {pausedTotal > 0 && ` · ${pausedTotal} paused`}
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="min-w-0 lg:col-span-7">
            <Card data-card className="overflow-hidden">
              <CardHeader className="pb-3">
                <div>
                  <CardTitle>All recurring</CardTitle>
                  <CardDescription>
                    {filtering ? `${visible.length} matching` : 'Soonest first'}
                  </CardDescription>
                </div>
              </CardHeader>
              <div className="flex flex-wrap items-center gap-2 px-5 pb-3">
                <div className="relative min-w-48 flex-1">
                  <LuSearch
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted-foreground"
                  />
                  <Input
                    type="search"
                    aria-label="Search recurring"
                    placeholder="Search recurring…"
                    size="sm"
                    className="pl-10"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                </div>
                <div className="w-36">
                  <Select
                    aria-label="Filter"
                    size="sm"
                    value={view}
                    onChange={(e) => setView(e.target.value)}
                  >
                    <option value="all">All</option>
                    <option value="income">Income</option>
                    <option value="expense">Expenses</option>
                    <option value="paused">Paused</option>
                  </Select>
                </div>
                {filtering && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setQuery('')
                      setView('all')
                    }}
                  >
                    <LuX aria-hidden="true" /> Clear filters
                  </Button>
                )}
              </div>

              {visible.length === 0 ? (
                <EmptyState
                  icon={LuRepeat}
                  title="No matches"
                  text="Nothing fits those filters. Try loosening them."
                />
              ) : (
                <>
                  {active.length > 0 && list(active)}
                  {paused.length > 0 && (
                    <>
                      <p className="border-t border-border px-5 py-3 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                        Paused
                      </p>
                      {list(paused)}
                    </>
                  )}
                </>
              )}
            </Card>
          </div>
        </div>
      )}

      <Modal
        isOpen={dialog !== null}
        onClose={() => setDialog(null)}
        icon={LuRepeat}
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
        icon={LuTrash2}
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
