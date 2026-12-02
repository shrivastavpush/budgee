import { useEffect, useMemo, useState } from 'react'
import {
  IconChevronLeft,
  IconChevronRight,
  IconCalendar,
  IconDownload,
  IconPlus,
} from '@/shared/utils/icons'
import { cn } from '@/shared/lib/utils'
import { useCategoryNames } from '@/shared/utils/categoryStore'
import { errorMessage } from '@/shared/utils/errorMessage'
import { haptic } from '@/shared/utils/haptics'
import { monthOf, monthRange } from '@/shared/utils/dateRange'
import { RangeModal } from './FilterModals'
import IconButton from './IconButton'
import SearchField from './SearchField'
import { collapseWhenSearching } from './searchCollapse'
import { prepareOverviewData } from '@/shared/utils/helper'
import Money from './Money'
import { Button } from '@/shared/ui/primitives/button'
import {
  ChartCardSkeleton,
  ListCardSkeleton,
  StatCardSkeleton,
} from '@/shared/ui/skeletons'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/ui/primitives/card'
import { Select } from '@/shared/ui/primitives/select'
import SegmentedControl from '@/shared/ui/SegmentedControl'
import TrendBars from '@/shared/charts/TrendBars'
import ErrorState from './ErrorState'
import PageHeader from './PageHeader'
import StatCard from './StatCard'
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
    haptic('select')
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
  const categories = useCategoryNames(kind)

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
        className="relative min-w-40 flex-1"
        label={`Search ${kind}`}
        placeholder={`Search ${kind}…`}
        value={text}
        onChange={setText}
        onFocusChange={setFocused}
      />

      {categories.length > 0 && (
        <div
          inert={focused}
          className={cn(
            'order-last w-full sm:order-none sm:w-40',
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
            <option value="">All categories</option>
            {categories.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </Select>
        </div>
      )}

      <div
        inert={focused}
        className={cn('w-36 shrink-0', collapseWhenSearching(focused))}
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

// Shared screen for the Income and Expense pages.
const RANGES = [
  { value: 7, label: '7D' },
  { value: 30, label: '30D' },
  { value: 90, label: '90D' },
]
const rangeText = (days) => `Daily totals, last ${days} days`

const TransactionsView = ({
  title,
  description,
  kind, // 'income' | 'expense'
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
  chartTitle,
  days,
  onDays,
  emptyTitle,
  emptyText,
}) => {
  const chartData = useMemo(
    () =>
      prepareOverviewData(overview).map(({ month, amount }) => ({
        label: month.replace(/-\d{4}$/, '').replace('-', ' '),
        amount,
      })),
    [overview]
  )
  const total = useMemo(
    () => (overview || []).reduce((sum, r) => sum + (r.amount || 0), 0),
    [overview]
  )
  const initialLoad = loading && items.length === 0
  const categoryNames = useCategoryNames(kind) // lets the skeleton match the filter row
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

  return (
    <div className="space-y-6 lg:space-y-8">
      <PageHeader
        title={title}
        description={description}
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

      {error && items.length === 0 && !loading ? (
        <Card data-card>
          <ErrorState
            title={`Couldn't load ${kind}`}
            text={errorMessage(error)}
            onRetry={onRetry}
          />
        </Card>
      ) : (
        /* Phones: chart above the list. Large screens: summary on the left, list on the right. */
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start lg:gap-8">
          <div className="lg:sticky lg:top-24 lg:col-span-5">
            {initialLoad ? (
              <ChartCardSkeleton
                title={chartTitle}
                description={rangeText(days)}
                figure
                toggle
              />
            ) : (
              <Card data-card>
                <CardHeader>
                  <div>
                    <CardTitle>{chartTitle}</CardTitle>
                    <CardDescription>
                      {monthOf(filters)
                        ? `Daily totals, ${monthLabel(monthOf(filters))}`
                        : rangeText(days)}
                    </CardDescription>
                    <p className="mt-1 text-3xl font-semibold tracking-tight">
                      <Money value={total} rollId={`${kind}-total`} />
                    </p>
                  </div>
                </CardHeader>
                <CardContent>
                  {!filters.from && !filters.to && (
                    <SegmentedControl
                      label="Chart range"
                      options={RANGES}
                      value={days}
                      onChange={onDays}
                      className="mb-5"
                    />
                  )}
                  <TrendBars
                    data={chartData}
                    color={
                      kind === 'income'
                        ? 'var(--income-color)'
                        : 'var(--expense-color)'
                    }
                  />
                </CardContent>
              </Card>
            )}
          </div>
          <div className="min-w-0 lg:col-span-7">
            {initialLoad ? (
              <ListCardSkeleton
                filters
                category={categoryNames.length > 0}
                title={`All ${kind}`}
                description="Newest first"
              />
            ) : (
              <Card data-card className="overflow-hidden">
                <CardHeader className="pb-3">
                  <div>
                    <CardTitle>All {kind}</CardTitle>
                    <CardDescription>
                      {activeCount > 0 && summary ? (
                        <>
                          {pagination?.total ?? items.length} matching ·{' '}
                          <Money value={summary.totalAmount} plain />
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
                  emptyTitle={activeCount > 0 ? 'No matches' : emptyTitle}
                  emptyText={
                    activeCount > 0
                      ? 'Nothing fits those filters. Try loosening them.'
                      : emptyText
                  }
                  emptyAction={
                    activeCount > 0 ? (
                      <Button size="sm" variant="outline" onClick={clearAll}>
                        Clear filters
                      </Button>
                    ) : (
                      <Button size="sm" onClick={onAdd}>
                        <IconPlus aria-hidden="true" /> Add {kind}
                      </Button>
                    )
                  }
                />
                {pagination?.pages > 1 && (
                  <div className="flex items-center justify-between border-t border-border px-5 py-3">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={pagination.page <= 1}
                      onClick={() => onPageChange(pagination.page - 1)}
                    >
                      Previous
                    </Button>
                    <span className="text-xs text-muted-foreground">
                      Page {pagination.page} of {pagination.pages}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={pagination.page >= pagination.pages}
                      onClick={() => onPageChange(pagination.page + 1)}
                    >
                      Next
                    </Button>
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
