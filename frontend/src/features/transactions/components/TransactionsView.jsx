import { useEffect, useMemo, useRef, useState } from 'react'
import {
  IconChevronLeft,
  IconChevronRight,
  IconPlus,
} from '@/shared/utils/icons'
import { cn } from '@/shared/lib/utils'
import { useCategoryState, useGroupList } from '@/shared/store'
import { errorMessage } from '@/shared/api'
import { monthOf, monthRange } from '@/shared/utils/dateRange'
import { RangeModal } from './FilterModals'
import IconButton from '@/shared/ui/IconButton.jsx'
import SearchField from '@/shared/ui/SearchField.jsx'
import { collapseWhenSearching } from '@/shared/ui/searchCollapse.js'
import { prepareOverviewData } from '@/shared/utils/helper'
import Money from '@/shared/ui/Money.jsx'
import { Button } from '@/shared/ui/primitives/button'
import { ChartCardSkeleton, ListCardSkeleton } from '@/shared/ui/skeletons'
import { NO_MATCH } from '@/shared/ui/copy'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/ui/primitives/card'
import { SearchableSelect } from '@/shared/ui/primitives/searchable-select'
import TrendArea from '@/shared/charts/TrendArea'
import ErrorState from '@/shared/ui/ErrorState.jsx'
import PageHeader from '@/shared/ui/PageHeader.jsx'
import SegmentedControl from '@/shared/ui/SegmentedControl.jsx'
import { StatGrid } from '@/shared/ui/Summary'
import TransactionList from './TransactionList'
import { FILTER_BAR, LIST_BODY, SPLIT, STACK } from '@/shared/ui/layoutStyle'
import { formatDate } from '@/shared/utils/dateFormat.js'
import CardHeading from '@/shared/ui/CardHeading'
import BulkBar from './BulkBar'
import SavedFilters from './SavedFilters'
import ActiveFilters from './ActiveFilters'
import { notify } from '@/shared/utils/notify.js'

const monthLabel = ({ y, m }) => formatDate(new Date(y, m, 1), 'monthShort')

// "Last 30 days" <-> this month <-> earlier months, one tap at a time.
const MonthStepper = ({ filters, onChange }) => {
  const month = monthOf(filters)
  const custom = !month && Boolean(filters.from || filters.to)
  const now = new Date()
  const step = (delta) => {
    if (!month) {
      // Entering month view starts at the current month.
      if (delta < 0) onChange(monthRange(now.getFullYear(), now.getMonth()))
      return
    }
    const next = new Date(month.y, month.m + delta, 1)
    if (next > now)
      onChange({ from: '', to: '' }) // past this month: back to rolling
    else onChange(monthRange(next.getFullYear(), next.getMonth()))
  }
  return (
    <div className="flex shrink-0 items-center rounded-full border border-border bg-card sm:flex-none">
      <IconButton
        size="round"
        icon={IconChevronLeft}
        label={month ? 'Previous month' : 'Show by month'}
        onClick={() => step(-1)}
      />
      <span
        aria-live="polite"
        className="w-24 px-1 text-center text-sm font-medium whitespace-nowrap"
      >
        {month ? monthLabel(month) : custom ? 'Custom range' : 'Last 30 days'}
      </span>
      <IconButton
        size="round"
        icon={IconChevronRight}
        label="Next month"
        disabled={!month}
        onClick={() => step(1)}
      />
    </div>
  )
}

const TYPES = [
  { value: 'all', label: 'All' },
  { value: 'expense', label: 'Expenses' },
  { value: 'income', label: 'Income' },
]
const NOUN = {
  all: 'transactions',
  expense: 'expenses',
  income: 'income',
}

// Category names for the dropdown: one list for a type, both (grouped) for All.
// Switching type drops a chosen name that isn't in the new list (see Transactions page).
const useCategoryGroups = (kind) => {
  const { items } = useCategoryState()
  const of = (t) => items.filter((c) => c.type === t).map((c) => c.name)
  if (kind === 'all') {
    return [
      { label: 'Expenses', names: of('expense') },
      { label: 'Income', names: of('income') },
    ].filter((g) => g.names.length)
  }
  return [{ label: null, names: of(kind) }]
}

const MAX_BULK = 100 // the API's limit per request

const SORTS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'highest', label: 'Highest amount' },
  { value: 'lowest', label: 'Lowest amount' },
]

// Search, amount range and sort for the list. Typing is debounced so each
// keystroke doesn't hit the API.
const FilterBar = ({ filters, onFilters, kind }) => {
  const [text, setText] = useState(filters.q || '')
  const [focused, setFocused] = useState(false)
  const groups = useCategoryGroups(kind)
  const hasCategories = groups.some((g) => g.names.length > 0)
  const trips = useGroupList()

  useEffect(() => {
    if (text === (filters.q || '')) return
    const id = setTimeout(() => onFilters({ q: text.trim() }), 300)
    return () => clearTimeout(id)
    // onFilters changes identity every render; only the typed text should retrigger
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text])

  return (
    <div className={FILTER_BAR}>
      <SearchField
        className="relative min-w-40 flex-1 basis-full sm:basis-auto"
        label={`Search ${NOUN[kind]}`}
        placeholder={`Search ${NOUN[kind]}…`}
        value={text}
        onChange={setText}
        onFocusChange={setFocused}
      />

      {hasCategories && (
        <div
          inert={focused}
          className={cn(
            'order-last min-w-[8.5rem] flex-1 sm:order-none sm:w-40 sm:min-w-0 sm:flex-none',
            collapseWhenSearching(focused),
            // phones: this one sits on its own line, so it folds away vertically
            focused && 'max-sm:m-0 max-sm:h-0'
          )}
        >
          <SearchableSelect
            aria-label="Category"
            size="sm"
            value={filters.category || ''}
            options={[
              {
                value: '',
                label: kind === 'income' ? 'All sources' : 'All categories',
              },
              ...groups.flatMap((g) =>
                g.names.map((name) => ({
                  value: name,
                  label: name,
                  group: g.label,
                }))
              ),
            ]}
            onChange={(category) => onFilters({ category })}
            noResultsText="No matching categories"
          />
        </div>
      )}

      {trips.length > 0 && (
        <div
          inert={focused}
          className={cn(
            'order-last min-w-[8.5rem] flex-1 sm:order-none sm:w-40 sm:min-w-0 sm:flex-none',
            collapseWhenSearching(focused),
            focused && 'max-sm:m-0 max-sm:h-0'
          )}
        >
          <SearchableSelect
            aria-label="Trip or group"
            size="sm"
            value={filters.groupId || ''}
            options={[
              { value: '', label: 'All trips & groups' },
              ...trips.map((g) => ({ value: String(g.id), label: g.name })),
            ]}
            onChange={(groupId) => onFilters({ groupId })}
            noResultsText="No matching trips or groups"
          />
        </div>
      )}

      <div
        inert={focused}
        className={cn(
          'min-w-[8.5rem] shrink-0 sm:w-36 sm:min-w-0 sm:flex-none',
          hasCategories ? 'flex-1' : 'w-full',
          collapseWhenSearching(focused)
        )}
      >
        <SearchableSelect
          aria-label="Sort"
          size="sm"
          searchable={false}
          value={filters.sort || 'newest'}
          options={SORTS}
          onChange={(sort) => onFilters({ sort })}
        />
      </div>
    </div>
  )
}

const EMPTY = {
  all: {
    title: 'Your money story starts here',
    text: 'Add your first expense or income and it shows up here.',
  },
  expense: {
    title: 'No expenses yet',
    text: 'Add one and Budgee starts showing where your money goes.',
  },
  income: {
    title: 'No income yet',
    text: 'Add your salary, or any money coming in.',
  },
}

const CHART = {
  all: { title: 'Spending trend', color: 'var(--expense-color)' },
  expense: { title: 'Spending trend', color: 'var(--expense-color)' },
  income: { title: 'Income trend', color: 'var(--income-color)' },
}

// Loads the next page when scrolled into view; the button is the fallback (and the
// keyboard route).
const LoadMore = ({ loading, failed, onLoadMore }) => {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    // After a failure only the button retries: auto-loading would loop on a failing server.
    if (!el || loading || failed || !('IntersectionObserver' in window)) return
    const io = new IntersectionObserver(
      ([entry]) => entry.isIntersecting && onLoadMore(),
      { rootMargin: '200px' }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [loading, failed, onLoadMore])
  return (
    <div className="flex justify-center border-t border-border px-5 py-3">
      <Button
        ref={ref}
        size="sm"
        variant="outline"
        disabled={loading}
        onClick={onLoadMore}
      >
        {loading
          ? 'Loading…'
          : failed
            ? 'Couldn’t load. Try again'
            : 'Load more'}
      </Button>
    </div>
  )
}

// The one screen for income and expenses: a switch (All, Expenses, Income), one search,
// one date range and the dropdown filters. `overview` rows are { date, income, expense }.
const TransactionsView = ({
  items,
  loading,
  error,
  onRetry,
  overview,
  matchCount,
  hasMore,
  loadMoreFailed,
  loadingMore,
  onLoadMore,
  onAdd,
  onEdit,
  onDelete,
  onBulk,
  onDownload,
  filters = {},
  summary,
  onFilters,
  onClearFilters,
}) => {
  const kind = filters.type || 'all'
  const chartData = useMemo(
    () =>
      prepareOverviewData(
        (overview || []).map((r) => ({
          date: r.date,
          amount: kind === 'income' ? r.income : r.expense,
        }))
      ).map(({ month, amount }) => ({
        label: month.replace(/-\d{4}$/, '').replace('-', ' '),
        amount,
      })),
    [overview, kind]
  )
  const total = useMemo(
    () =>
      (overview || []).reduce(
        (sum, r) => sum + ((kind === 'income' ? r.income : r.expense) || 0),
        0
      ),
    [overview, kind]
  )
  const initialLoad = loading && items.length === 0
  const trips = useGroupList()
  const hasCategories = useCategoryState().items.length > 0 // skeleton matches the filter row
  const [clearCount, setClearCount] = useState(0) // remounts inputs on "Clear"
  // A from/to that is not one calendar month is a custom range (the stepper shows months).
  const customRange = Boolean(filters.from || filters.to) && !monthOf(filters)
  const activeCount = [
    'q',
    'from',
    'to',
    'category',
    'groupId',
    'min',
    'max',
  ].filter((k) => filters[k]).length
  // Select mode: tick rows, then delete or recategorize them together (up to 100).
  // Leaving the filtered view you ticked rows in ends the mode.
  const [select, setSelect] = useState({
    on: false,
    rows: new Map(),
    at: filters,
  })
  if (select.at !== filters && select.on) {
    setSelect({ on: false, rows: new Map(), at: filters })
  }
  const selection = {
    on: select.on,
    selected: new Set(select.rows.keys()),
    toggle: (item) =>
      setSelect((s) => {
        const rows = new Map(s.rows)
        if (rows.has(item.id)) rows.delete(item.id)
        else if (rows.size >= MAX_BULK) {
          notify.info(`You can select up to ${MAX_BULK} at a time`)
        } else rows.set(item.id, item.raw)
        return { ...s, rows }
      }),
  }
  const endSelect = () => setSelect({ on: false, rows: new Map(), at: filters })
  const doBulk = async (action, category) => {
    const ok = await onBulk([...select.rows.values()], action, category)
    if (ok) endSelect()
    return ok
  }
  const clearAll = () => {
    setClearCount((n) => n + 1)
    onClearFilters()
  }
  const chart = CHART[kind]

  return (
    <div className={STACK}>
      <PageHeader
        title="Transactions"
        description="Everything you earn and spend, in one place."
        actions={
          <>
            <MonthStepper filters={filters} onChange={onFilters} />
            <RangeModal
              filters={filters}
              onApply={onFilters}
              onDownload={onDownload}
              active={customRange}
              className="min-w-32 flex-1 self-stretch px-5 sm:flex-none sm:self-auto"
            />
          </>
        }
      />

      <SegmentedControl
        label="Show"
        options={TYPES}
        value={kind}
        onChange={(value) => onFilters({ type: value === 'all' ? '' : value })}
        className="w-full sm:w-80"
      />

      {error && items.length === 0 && !loading ? (
        <Card data-card>
          <ErrorState
            title="Couldn't load transactions"
            text={errorMessage(error)}
            onRetry={onRetry}
          />
        </Card>
      ) : (
        /* Phones: recent activity first. Wide tablets and desktops: summary beside the list. */
        <div className={SPLIT}>
          <div className="order-2 tablet-wide:order-1 tablet-wide:sticky tablet-wide:top-24 tablet-wide:col-span-5">
            {initialLoad ? (
              <ChartCardSkeleton
                title={chart.title}
                description="Daily totals, last 30 days"
                figure
              />
            ) : (
              <Card data-card>
                <CardHeader>
                  <div className="w-full">
                    <CardTitle>{chart.title}</CardTitle>
                    <CardDescription>
                      {monthOf(filters)
                        ? `Daily totals, ${monthLabel(monthOf(filters))}`
                        : 'Daily totals, last 30 days'}
                    </CardDescription>
                    {kind === 'all' ? (
                      summary?.income !== undefined && (
                        <div className="mt-3">
                          <StatGrid
                            income={summary.income}
                            expense={summary.expense}
                            net={summary.net}
                          />
                        </div>
                      )
                    ) : (
                      <p className="type-figure mt-1">
                        <Money value={total} rollId={`${kind}-total`} />
                      </p>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  <TrendArea data={chartData} color={chart.color} />
                </CardContent>
              </Card>
            )}
          </div>
          <div className="order-1 min-w-0 tablet-wide:order-2 tablet-wide:col-span-7">
            {initialLoad ? (
              <ListCardSkeleton
                rows={10}
                filters
                category={hasCategories}
                title={`All ${NOUN[kind]}`}
                description="Newest first"
              />
            ) : (
              <Card data-card>
                <CardHeading
                  flush
                  action={
                    onBulk &&
                    items.length > 0 &&
                    !select.on && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setSelect({ ...select, on: true })}
                      >
                        Select
                      </Button>
                    )
                  }
                  title={`All ${NOUN[kind]}`}
                  description={
                    activeCount > 0 && summary ? (
                      <>
                        {matchCount} matching ·{' '}
                        <Money value={summary.totalAmount} plain />
                        {kind === 'all' && ' net'}
                      </>
                    ) : (
                      (SORTS.find((s) => s.value === (filters.sort || 'newest'))
                        ?.label ?? 'Newest first')
                    )
                  }
                />
                <FilterBar
                  key={`filters-${clearCount}`}
                  filters={filters}
                  onFilters={onFilters}
                  kind={kind}
                />
                <ActiveFilters
                  filters={filters}
                  tripName={(id) =>
                    trips.find((g) => String(g.id) === String(id))?.name
                  }
                  onApply={onFilters}
                  onRemove={(patch) => {
                    setClearCount((n) => n + 1) // the search box shows the new text
                    onFilters(patch)
                  }}
                />
                <SavedFilters
                  filters={filters}
                  onApply={(patch) => {
                    setClearCount((n) => n + 1) // remount the search box with the new text
                    onFilters(patch)
                  }}
                />
                <div className={LIST_BODY}>
                  <TransactionList
                    items={items}
                    onEdit={onEdit}
                    onDelete={onDelete}
                    selection={selection}
                    emptyTitle={
                      activeCount > 0 ? NO_MATCH.title : EMPTY[kind].title
                    }
                    emptyText={
                      activeCount > 0 ? NO_MATCH.text : EMPTY[kind].text
                    }
                    emptyAction={
                      activeCount > 0 ? (
                        <Button size="sm" variant="outline" onClick={clearAll}>
                          Clear filters
                        </Button>
                      ) : (
                        <Button size="sm" onClick={onAdd}>
                          <IconPlus aria-hidden="true" /> Add{' '}
                          {kind === 'all' ? 'transaction' : kind}
                        </Button>
                      )
                    }
                  />
                  {select.on && (
                    <BulkBar
                      count={select.rows.size}
                      onDelete={() => doBulk('delete')}
                      onRecategorize={(category) =>
                        doBulk('recategorize', category)
                      }
                      onDone={endSelect}
                    />
                  )}
                  {hasMore && (
                    <LoadMore
                      loading={loadingMore}
                      failed={loadMoreFailed}
                      onLoadMore={onLoadMore}
                    />
                  )}
                </div>
              </Card>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default TransactionsView
