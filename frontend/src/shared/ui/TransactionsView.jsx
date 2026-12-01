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
import { haptic } from '@/shared/utils/haptics'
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
import { Select } from '@/shared/ui/primitives/select'
import { Label } from '@/shared/ui/primitives/label'
import TrendBars from '@/shared/charts/TrendBars'
import PageHeader from './PageHeader'
import StatCard from './StatCard'
import TransactionList from './TransactionList'

const pad = (n) => String(n).padStart(2, '0')
const monthRange = (y, m) => {
  const last = new Date(y, m + 1, 0).getDate()
  return {
    from: `${y}-${pad(m + 1)}-01`,
    to: `${y}-${pad(m + 1)}-${pad(last)}`,
  }
}
// Is the active from/to exactly one calendar month? -> { y, m } (m is 0-based)
const monthOf = ({ from, to } = {}) => {
  if (!from || !to) return null
  const [y, m, d] = from.split('-').map(Number)
  const r = monthRange(y, m - 1)
  return d === 1 && r.from === from && r.to === to ? { y, m: m - 1 } : null
}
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
  const btn =
    'flex size-9 cursor-pointer items-center justify-center rounded-full text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-40 pointer-coarse:size-11'
  return (
    <div className="flex items-center rounded-full border border-border bg-card">
      <button
        type="button"
        aria-label={month ? 'Previous month' : 'Show by month'}
        onClick={() => step(-1)}
        className={btn}
      >
        <LuChevronLeft aria-hidden="true" />
      </button>
      <span
        aria-live="polite"
        className="min-w-28 px-1 text-center text-sm font-medium"
      >
        {month ? monthLabel(month) : custom ? 'Custom range' : 'Last 30 days'}
      </span>
      <button
        type="button"
        aria-label="Next month"
        disabled={!month}
        onClick={() => step(1)}
        className={btn}
      >
        <LuChevronRight aria-hidden="true" />
      </button>
    </div>
  )
}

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
              size="sm"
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
              size="sm"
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
          size="sm"
          className="pl-10"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </div>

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
                size="sm"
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
                size="sm"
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
            <MonthStepper
              filters={filters}
              onChange={(range) => {
                setClearCount((n) => n + 1) // resets the custom-range popover
                onFilters(range)
              }}
            />
            <RangePopover
              key={`range-${clearCount}`}
              onDownload={onDownload}
              onFilter={onFilters}
            />
          </>
        }
      />

      {initialLoad ? (
        <ChartCardSkeleton title={chartTitle} description={chartDescription} />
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
              height={200}
            />
          </CardContent>
        </Card>
      )}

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
