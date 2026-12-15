import { useEffect, useMemo, useState } from 'react'
import {
  IconChevronLeft,
  IconChevronRight,
  IconPlus,
} from '@/shared/utils/icons'
import { cn } from '@/shared/lib/utils'
import { useCategoryState } from '@/shared/store'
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
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/ui/primitives/card'
import { Select } from '@/shared/ui/primitives/select'
import TrendArea from '@/shared/charts/TrendArea'
import ErrorState from '@/shared/ui/ErrorState.jsx'
import PageHeader from '@/shared/ui/PageHeader.jsx'
import SegmentedControl from '@/shared/ui/SegmentedControl.jsx'
import { StatGrid } from '@/shared/ui/Summary'
import TransactionList from './TransactionList'

const monthLabel = ({ y, m }) =>
  new Date(y, m, 1).toLocaleDateString('en-IN', {
    month: 'short',
    year: 'numeric',
  })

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

  useEffect(() => {
    if (text === (filters.q || '')) return
    const id = setTimeout(() => onFilters({ q: text.trim() }), 300)
    return () => clearTimeout(id)
    // onFilters changes identity every render; only the typed text should retrigger
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text])

  return (
    <div className="flex flex-wrap items-center gap-2 px-5 pb-3">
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
            'order-last min-w-0 flex-1 sm:order-none sm:w-40 sm:flex-none',
            collapseWhenSearching(focused),
            // phones: this one sits on its own line, so it folds away vertically
            focused && 'max-sm:m-0 max-sm:h-0'
          )}
        >
          <Select
            aria-label="Category"
            size="sm"
            value={filters.category || ''}
            onChange={(e) => onFilters({ category: e.target.value })}
          >
            <option value="">
              {kind === 'income' ? 'All sources' : 'All categories'}
            </option>
            {groups.map((g) =>
              g.label ? (
                <optgroup key={g.label} label={g.label}>
                  {g.names.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </optgroup>
              ) : (
                g.names.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))
              )
            )}
          </Select>
        </div>
      )}

      <div
        inert={focused}
        className={cn(
          'min-w-0 shrink-0 sm:w-36 sm:flex-none',
          hasCategories ? 'flex-1' : 'w-full',
          collapseWhenSearching(focused)
        )}
      >
        <Select
          aria-label="Sort"
          size="sm"
          value={filters.sort || 'newest'}
          onChange={(e) => onFilters({ sort: e.target.value })}
        >
          {SORTS.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </Select>
      </div>
    </div>
  )
}

const EMPTY = {
  all: {
    title: 'No transactions yet',
    text: 'Use Add to record your first expense or income.',
  },
  expense: {
    title: 'No expenses yet',
    text: 'Use Add to record your first expense.',
  },
  income: {
    title: 'No income yet',
    text: 'Use Add to record your first income.',
  },
}

const CHART = {
  all: { title: 'Spending trend', color: 'var(--expense-color)' },
  expense: { title: 'Spending trend', color: 'var(--expense-color)' },
  income: { title: 'Income trend', color: 'var(--income-color)' },
}

// The one screen for income and expenses: a switch (All, Expenses, Income), one search,
// one date range and the dropdown filters. `overview` rows are { date, income, expense }.
const TransactionsView = ({
  items,
  loading,
  error,
  onRetry,
  overview,
  pagination,
  onPageChange,
  onAdd,
  onEdit,
  onDelete,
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
  const hasCategories = useCategoryState().items.length > 0 // skeleton matches the filter row
  const [clearCount, setClearCount] = useState(0) // remounts inputs on "Clear"
  // A from/to that is not one calendar month is a custom range (the stepper shows months).
  const customRange = Boolean(filters.from || filters.to) && !monthOf(filters)
  const activeCount = ['q', 'from', 'to', 'category'].filter(
    (k) => filters[k]
  ).length
  const clearAll = () => {
    setClearCount((n) => n + 1)
    onClearFilters()
  }
  const chart = CHART[kind]

  return (
    <div className="space-y-6 lg:space-y-8">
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
        <div className="grid grid-cols-1 gap-6 tablet-wide:grid-cols-12 tablet-wide:items-start tablet-wide:gap-8">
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
                      <p className="mt-1 text-3xl font-semibold tracking-tight">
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
              <Card data-card className="overflow-hidden">
                <CardHeader className="pb-3">
                  <div>
                    <CardTitle>All {NOUN[kind]}</CardTitle>
                    <CardDescription>
                      {activeCount > 0 && summary ? (
                        <>
                          {pagination?.total ?? items.length} matching ·{' '}
                          <Money value={summary.totalAmount} plain />
                          {kind === 'all' && ' net'}
                        </>
                      ) : (
                        (SORTS.find(
                          (s) => s.value === (filters.sort || 'newest')
                        )?.label ?? 'Newest first')
                      )}
                    </CardDescription>
                  </div>
                </CardHeader>
                <FilterBar
                  key={`filters-${clearCount}`}
                  filters={filters}
                  onFilters={onFilters}
                  kind={kind}
                />
                <TransactionList
                  items={items}
                  onEdit={onEdit}
                  onDelete={onDelete}
                  emptyTitle={
                    activeCount > 0 ? 'No matches' : EMPTY[kind].title
                  }
                  emptyText={
                    activeCount > 0
                      ? 'Nothing fits those filters. Try loosening them.'
                      : EMPTY[kind].text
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
                {pagination?.pages > 1 && (
                  <div className="flex items-center justify-between border-t border-border px-5 py-3">
                    <IconButton
                      icon={IconChevronLeft}
                      label="Previous page"
                      size="round"
                      disabled={pagination.page <= 1}
                      onClick={() => onPageChange(pagination.page - 1)}
                    />
                    <span className="text-xs text-muted-foreground">
                      Page {pagination.page} of {pagination.pages}
                    </span>
                    <IconButton
                      icon={IconChevronRight}
                      label="Next page"
                      size="round"
                      disabled={pagination.page >= pagination.pages}
                      onClick={() => onPageChange(pagination.page + 1)}
                    />
                  </div>
                )}
              </Card>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default TransactionsView
