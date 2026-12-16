import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useShell } from '@/app/shell/ShellContext'
import { useFabAction } from '@/app/shell/useFabAction'
import {
  IconPause,
  IconPlay,
  IconPlus,
  IconRepeat,
  IconDelete,
  IconEdit,
} from '@/shared/utils/icons'
import { formatTransactionDate } from '@/shared/utils/helper'
import Money from '@/shared/ui/Money'
import Modal from '@/shared/ui/Modal'
import DeleteAlert from '@/shared/ui/DeleteAlert'
import EmptyState from '@/shared/ui/EmptyState'
import ErrorState from '@/shared/ui/ErrorState'
import { errorMessage } from '@/shared/api'
import ItemIcon from '@/shared/ui/ItemIcon'
import SwipeRow from '@/shared/ui/SwipeRow'
import SwipeHint from '@/shared/ui/SwipeHint'
import { dismissHint, useHint } from '@/shared/utils/useHint'
import IconButton from '@/shared/ui/IconButton'
import Amount from '@/shared/ui/Amount'
import { useDevice } from '@/app/device/DeviceContext'
import PageHeader from '@/shared/ui/PageHeader'
import { Button } from '@/shared/ui/primitives/button'
import { ListCardSkeleton, SummaryCardSkeleton } from '@/shared/ui/skeletons'
import { NO_MATCH } from '@/shared/ui/copy'
import SearchField from '@/shared/ui/SearchField'
import { collapseWhenSearching } from '@/shared/ui/searchCollapse'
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
const Row = ({ item, onToggle, onEdit, onDelete, peek }) => {
  const { isTouch } = useDevice()
  return (
    <SwipeRow
      peek={peek}
      onSwipe={() => dismissHint('swipe-recurring')}
      swipeRight={{
        label: item.active ? 'Pause' : 'Resume',
        icon: item.active ? IconPause : IconPlay,
        tone: 'warn',
        onCommit: () => onToggle(item),
      }}
      swipeLeft={{
        label: 'Delete',
        icon: IconDelete,
        tone: 'danger',
        onCommit: () => onDelete(item), // confirms first, so the row stays put
      }}
    >
      <div
        onClick={isTouch ? () => onEdit(item) : undefined}
        className={cn(
          'group flex items-center gap-3 px-5 py-3 transition-colors hover:bg-muted/50',
          isTouch && 'cursor-pointer active:bg-muted/50'
        )}
      >
        <ItemIcon
          name={item.name}
          icon={item.icon}
          type={item.type}
          muted={!item.active}
        />

        <div className="min-w-0 flex-1">
          <p
            className={cn(
              'truncate text-sm font-medium',
              !item.active && 'text-muted-foreground'
            )}
          >
            {item.name}
          </p>
          {/* Same two-line shape as a transaction row; the amount's sign and colour
              already say income or expense. */}
          <p className="truncate text-xs text-muted-foreground">
            {FREQ_LABEL[item.frequency]} ·{' '}
            {item.active ? (
              `Next ${formatTransactionDate(item.nextRunAt, 'recent')}`
            ) : (
              <span className="font-medium text-[var(--warn-color)]">
                Paused
              </span>
            )}
            {item.note && ` · ${item.note}`}
          </p>
        </div>

        {/* Desktop only: touch screens use tap and swipe instead. */}
        {!isTouch && (
          <div className="flex items-center gap-1 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-focus-within:opacity-100 [@media(hover:hover)]:group-hover:opacity-100">
            <IconButton
              icon={item.active ? IconPause : IconPlay}
              label={`${item.active ? 'Pause' : 'Resume'} ${item.name}`}
              onClick={() => onToggle(item)}
            />
            <IconButton
              icon={IconEdit}
              label={`Edit ${item.name}`}
              onClick={() => onEdit(item)}
            />
            <IconButton
              icon={IconDelete}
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
  const { refreshKey } = useShell()
  const { items, loading, error, fetchItems, create, update, remove } =
    useRecurring()
  const location = useLocation()
  const navigate = useNavigate()
  const [dialog, setDialog] = useState(() =>
    location.state?.prefill ? { prefill: location.state.prefill } : null
  ) // null | { item?, prefill? }
  const [deleting, setDeleting] = useState(null)
  useFabAction('Add recurring', () => setDialog({}))

  // The prefill came with the navigation: drop it so a refresh doesn't reopen the dialog.
  useEffect(() => {
    if (location.state?.prefill) navigate('.', { replace: true, state: null })
  }, [location.state, navigate])

  useEffect(() => {
    fetchItems()
  }, [fetchItems, refreshKey])

  // What the active rules add up to in a typical month.
  const monthly = useMemo(() => {
    const total = (type) =>
      items
        .filter((i) => i.active && i.type === type)
        .reduce((t, i) => t + i.amount * PER_MONTH[i.frequency], 0)
    return { income: total('income'), expense: total('expense') }
  }, [items])

  const [query, setQuery] = useState('')
  const [searching, setSearching] = useState(false)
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

  const { isTouch } = useDevice()
  const hintOpen = useHint('swipe-recurring')
  const showHint = isTouch && hintOpen && items.length > 0

  const list = (rows, first = false) => (
    <ul className="divide-y divide-border">
      {rows.map((item, index) => (
        <Row
          key={item.id}
          peek={showHint && first && index === 0}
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
          <Button
            size="sm"
            className="w-full sm:w-auto"
            onClick={() => setDialog({})}
          >
            <IconPlus aria-hidden="true" /> New recurring
          </Button>
        }
      />

      {loading ? (
        <div className="grid grid-cols-1 gap-6 tablet-wide:grid-cols-12 tablet-wide:items-start tablet-wide:gap-8">
          <div className="tablet-wide:col-span-5">
            <SummaryCardSkeleton description="Net per month, from active rules" />
          </div>
          <div className="tablet-wide:col-span-7">
            <ListCardSkeleton
              rows={7}
              filters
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
            icon={IconRepeat}
            title="Nothing repeating yet"
            text="Add your salary, rent or a subscription once, and Budgee records it for you every time it's due."
            action={
              <Button size="sm" onClick={() => setDialog({})}>
                <IconPlus aria-hidden="true" /> New recurring
              </Button>
            }
          />
        </Card>
      ) : (
        // Same shape as Income and Expense: summary on the left, list on the right.
        <div className="grid grid-cols-1 gap-6 tablet-wide:grid-cols-12 tablet-wide:items-start tablet-wide:gap-8">
          <div className="tablet-wide:sticky tablet-wide:top-24 tablet-wide:col-span-5">
            <Card data-card>
              <CardHeader>
                <div>
                  <CardDescription>
                    Net per month, from active rules
                  </CardDescription>
                  <p className="type-figure mt-1">
                    <Money value={net} rollId="recurring-net" />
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

          <div className="min-w-0 tablet-wide:col-span-7">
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
                <SearchField
                  className="relative min-w-40 flex-1"
                  label="Search recurring"
                  placeholder="Search…"
                  value={query}
                  onChange={setQuery}
                  onFocusChange={setSearching}
                />
                <div
                  inert={searching}
                  className={cn(
                    'w-36 shrink-0',
                    collapseWhenSearching(searching)
                  )}
                >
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
              </div>

              {visible.length === 0 ? (
                <EmptyState
                  icon={IconRepeat}
                  title={NO_MATCH.title}
                  text={NO_MATCH.text}
                />
              ) : (
                <>
                  {showHint && (
                    <SwipeHint onDismiss={() => dismissHint('swipe-recurring')}>
                      Swipe right to pause, left to delete. Tap to edit.
                    </SwipeHint>
                  )}
                  {active.length > 0 && list(active, true)}
                  {paused.length > 0 && (
                    <>
                      <p className="border-t border-border px-5 py-3 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                        Paused
                      </p>
                      {list(paused, active.length === 0)}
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
        icon={IconRepeat}
        title={dialog?.item ? 'Edit recurring' : 'New recurring'}
        description="Starts on the date you pick (past dates can add the entries since then) and repeats until you pause or end it."
      >
        {dialog && (
          <RecurringForm
            key={dialog.item?.id ?? 'new'}
            initial={dialog.item}
            prefill={dialog.prefill}
            onSubmit={save}
          />
        )}
      </Modal>

      <Modal
        isOpen={deleting !== null}
        onClose={() => setDeleting(null)}
        icon={IconDelete}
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
