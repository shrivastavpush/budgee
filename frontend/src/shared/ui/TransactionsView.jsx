import { useMemo, useState } from 'react'
import {
  LuCalendarDays,
  LuDownload,
  LuListOrdered,
  LuPlus,
} from '@/shared/utils/icons'
import { prepareOverviewData } from '@/shared/utils/helper'
import Money from './Money'
import { Button } from '@/shared/ui/primitives/button'
import { Skeleton } from '@/shared/ui/primitives/skeleton'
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
              onFilter({})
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
  onFilter,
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

  return (
    <div className="space-y-6">
      <PageHeader
        title={title}
        description={description}
        actions={
          <>
            <RangePopover onDownload={onDownload} onFilter={onFilter} />
            <Button size="sm" onClick={onAdd}>
              <LuPlus aria-hidden="true" /> Add {kind}
            </Button>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        {initialLoad ? (
          <>
            <Skeleton className="h-28" />
            <Skeleton className="h-80 lg:col-span-2" />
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
        <Skeleton className="h-72" />
      ) : (
        <Card data-card className="overflow-hidden">
          <CardHeader className="pb-3">
            <div>
              <CardTitle>All {kind}</CardTitle>
              <CardDescription>Newest first</CardDescription>
            </div>
          </CardHeader>
          <TransactionList
            items={items}
            onEdit={onEdit}
            onDelete={onDelete}
            emptyTitle={emptyTitle}
            emptyText={emptyText}
            emptyAction={
              <Button size="sm" onClick={onAdd}>
                <LuPlus aria-hidden="true" /> Add {kind}
              </Button>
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
