import { useEffect, useMemo, useState } from 'react'
import {
  LuCalendarDays,
  LuDownload,
  LuListOrdered,
  LuPlus,
  LuSearch,
  LuX,
} from '@/shared/utils/icons'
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
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/shared/ui/primitives/popover'
import { Input } from '@/shared/ui/primitives/input'
import { Label } from '@/shared/ui/primitives/label'
import TrendBars from '@/shared/charts/TrendBars'
import PageHeader from './PageHeader'
import StatCard from './StatCard'
import TransactionList from './TransactionList'

// Custom date range: filters the list on screen and drives the Excel export.
const RangePopover = ({ onDownload, onFilter, disabled }) => {
  const [range, setRange] = useState({ from: '', to: '' })
  const active = Boolean(range.from || range.to)
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" disabled={disabled}>
          <LuCalendarDays aria-hidden="true" />{' '}
          {active ? 'Custom range' : 'Date range'}
        </Button>
      </PopoverTrigger>
      <PopoverContent>
        <p className="text-sm font-semibold">Custom range</p>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Show on screen or export to Excel. Leave empty for everything.
        </p>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="export-from">From</Label>
            <Input
              id="export-from"
              type="date"
              className="h-9 px-2 text-base sm:text-xs"
              value={range.from}
              max={range.to || undefined}
              onChange={(e) => setRange({ ...range, from: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="export-to">To</Label>
            <Input
              id="export-to"
              type="date"
              className="h-9 px-2 text-base sm:text-xs"
              value={range.to}
              min={range.from || undefined}
              onChange={(e) => setRange({ ...range, to: e.target.value })}
            />
          </div>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <Button size="sm" onClick={() => onFilter(range)}>
            Apply
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={!active}
            onClick={() => {
              setRange({ from: '', to: '' })
              onFilter({ from: '', to: '' })
            }}
          >
            Clear
          </Button>
        </div>
        <Button
          className="mt-3 w-full"
          size="sm"
          variant="outline"
          onClick={() => onDownload(range)}
        >
          <LuDownload aria-hidden="true" /> Download
        </Button>
      </PopoverContent>
    </Popover>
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
  const [amount, setAmount] = useState({
    min: filters.min ?? '',
    max: filters.max ?? '',
  })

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
          className="h-10 pl-10"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </div>

      <select
        aria-label="Sort"
        value={filters.sort || 'newest'}
        onChange={(e) => onFilters({ sort: e.target.value })}
        className="h-10 cursor-pointer rounded-xl border border-border bg-muted px-3 text-base outline-none focus-visible:ring-[3px] focus-visible:ring-ring/30 sm:text-sm"
      >
        {SORTS.map((s) => (
          <option key={s.value} value={s.value}>
            {s.label}
          </option>
        ))}
      </select>

      <Popover>
        <PopoverTrigger asChild>
          <Button variant={amountActive ? 'default' : 'outline'} size="sm">
            Amount
          </Button>
        </PopoverTrigger>
        <PopoverContent>
          <p className="text-sm font-semibold">Amount range (₹)</p>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="amount-min">Min</Label>
              <Input
                id="amount-min"
                type="number"
                inputMode="decimal"
                min="0"
                className="h-9 px-2"
                value={amount.min}
                onChange={(e) => setAmount({ ...amount, min: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="amount-max">Max</Label>
              <Input
                id="amount-max"
                type="number"
                inputMode="decimal"
                min="0"
                className="h-9 px-2"
                value={amount.max}
                onChange={(e) => setAmount({ ...amount, max: e.target.value })}
              />
            </div>
          </div>
          <div className="mt-4 flex gap-2">
            <Button
              size="sm"
              className="flex-1"
              onClick={() => onFilters({ min: amount.min, max: amount.max })}
            >
              Apply
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setAmount({ min: '', max: '' })
                onFilters({ min: '', max: '' })
              }}
            >
              Reset
            </Button>
          </div>
        </PopoverContent>
      </Popover>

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
  icon,
  items,
  loading,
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
  const activeCount = ['q', 'min', 'max', 'from', 'to'].filter(
    (k) => filters[k]
  ).length
  const clearAll = () => {
    setClearCount((n) => n + 1)
    onClearFilters()
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={title}
        description={description}
        actions={
          <>
            <RangePopover
              key={`range-${clearCount}`}
              onDownload={onDownload}
              onFilter={onFilters}
            />
            <Button size="sm" onClick={onAdd}>
              <LuPlus aria-hidden="true" /> Add {kind}
            </Button>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        {initialLoad ? (
          <>
            <div className="grid grid-cols-2 content-start gap-4 lg:col-span-1 lg:grid-cols-1">
              <StatCardSkeleton />
              <StatCardSkeleton />
              <div className="col-span-2 lg:col-span-1">
                <StatCardSkeleton />
              </div>
            </div>
            <ChartCardSkeleton
              title={chartTitle}
              description={chartDescription}
            />
          </>
        ) : (
          <>
            <div className="grid grid-cols-2 content-start gap-4 lg:col-span-1 lg:grid-cols-1">
              <StatCard
                icon={icon}
                tone={kind}
                label={`Total ${kind} (last 30 days)`}
                value={<Money value={total} />}
                hint={`${overview?.length || 0} active days`}
              />
              <StatCard
                icon={LuCalendarDays}
                label="Average per active day"
                value={
                  <Money
                    value={overview?.length ? total / overview.length : 0}
                  />
                }
              />
              <StatCard
                icon={LuListOrdered}
                label="Transactions"
                className="col-span-2 lg:col-span-1"
                value={String(pagination?.total ?? items.length)}
              />
            </div>
            <Card data-card className="lg:col-span-2">
              <CardHeader>
                <div>
                  <CardTitle>{chartTitle}</CardTitle>
                  <CardDescription>{chartDescription}</CardDescription>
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
                />
              </CardContent>
            </Card>
          </>
        )}
      </div>

      {initialLoad ? (
        <ListCardSkeleton title={`All ${kind}`} description="Newest first" />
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
                  (SORTS.find((s) => s.value === (filters.sort || 'newest'))
                    ?.label ?? 'Newest first')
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
  )
}

export default TransactionsView
