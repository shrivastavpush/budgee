import { useEffect, useMemo, useState } from 'react'
import {
  LuChevronLeft,
  LuChevronRight,
  LuCalendarDays,
  LuDownload,
  LuPlus,
  LuSearch,
  LuX,
} from '@/shared/utils/icons'
import { useCategoryNames } from '@/shared/utils/categoryStore'
import { errorMessage } from '@/shared/utils/errorMessage'
import { haptic } from '@/shared/utils/haptics'
import { monthOf, monthRange } from '@/shared/utils/dateRange'
import { AmountModal, RangeModal } from './FilterModals'
import IconButton from './IconButton'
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
import { Input } from '@/shared/ui/primitives/input'
import { Select } from '@/shared/ui/primitives/select'
import TrendBars from '@/shared/charts/TrendBars'
import ErrorState from './ErrorState'
import PageHeader from './PageHeader'
import StatCard from './StatCard'
import TransactionList from './TransactionList'

const monthLabel = ({ y, m }) =>
  new Date(y, m, 1).toLocaleDateString('en-IN', {
    month: 'long',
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
    <div className="flex items-center rounded-full border border-border bg-card">
      <IconButton
        size="round"
        icon={LuChevronLeft}
        label={month ? 'Previous month' : 'Show by month'}
        onClick={() => step(-1)}
      />
      <span
        aria-live="polite"
        className="min-w-24 px-1 text-center text-sm font-medium"
      >
        {month ? monthLabel(month) : custom ? 'Custom range' : 'Last 30 days'}
      </span>
      <IconButton
        size="round"
        icon={LuChevronRight}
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
const FilterBar = ({ filters, onFilters, onClear, kind, activeCount }) => {
  const [text, setText] = useState(filters.q || '')
  const categories = useCategoryNames(kind)

  useEffect(() => {
    if (text === (filters.q || '')) return
    const id = setTimeout(() => onFilters({ q: text.trim() }), 300)
    return () => clearTimeout(id)
    // onFilters changes identity every render; only the typed text should retrigger
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text])

  const amountActive = Boolean(filters.min || filters.max)

  return (
    <div className="flex flex-wrap items-center gap-2 px-5 pb-3">
      <div className="relative min-w-48 flex-1">
        <LuSearch
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          type="search"
          aria-label={`Search ${kind}`}
          placeholder={`Search ${kind}…`}
          size="sm"
          className="pl-10"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </div>

      {categories.length > 0 && (
        <div className="w-40">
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

      <div className="w-36">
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

      <AmountModal
        filters={filters}
        onApply={onFilters}
        active={amountActive}
      />

      {activeCount > 0 && (
        <Button variant="ghost" size="sm" onClick={onClear}>
          <LuX aria-hidden="true" /> Clear filters
        </Button>
      )}
    </div>
  )
}

// Shared screen for the Income and Expense pages.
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
  chartDescription,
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
  const [clearCount, setClearCount] = useState(0) // remounts inputs on "Clear"
  // A from/to that is not one calendar month is a custom range (the stepper shows months).
  const customRange = Boolean(filters.from || filters.to) && !monthOf(filters)
  const activeCount = ['q', 'min', 'max', 'from', 'to', 'category'].filter(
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
                description={chartDescription}
              />
            ) : (
              <Card data-card>
                <CardHeader>
                  <div>
                    <CardDescription>
                      {monthOf(filters)
                        ? `Daily totals, ${monthLabel(monthOf(filters))}`
                        : chartDescription}
                    </CardDescription>
                    <p className="mt-1 text-3xl font-semibold tracking-tight">
                      <Money value={total} />
                    </p>
                  </div>
                </CardHeader>
                <CardContent>
                  <TrendBars
                    data={chartData}
                    color={
                      kind === 'income'
                        ? 'var(--income-color)'
                        : 'var(--expense-color)'
                    }
                    height={240}
                  />
                </CardContent>
              </Card>
            )}
          </div>
          <div className="min-w-0 lg:col-span-7">
            {initialLoad ? (
              <ListCardSkeleton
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
                  onClear={clearAll}
                  kind={kind}
                  activeCount={activeCount}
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
                        <LuPlus aria-hidden="true" /> Add {kind}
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
