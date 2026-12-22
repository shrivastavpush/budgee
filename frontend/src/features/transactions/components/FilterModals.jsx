import { useState } from 'react'
import {
  IconCalendar,
  IconChevronLeft,
  IconChevronRight,
  IconDownload,
} from '@/shared/utils/icons'
import {
  dateRangeLabel,
  monthOf,
  monthRange,
  presets,
} from '@/shared/utils/dateRange'
import IconButton from '@/shared/ui/IconButton.jsx'
import Modal from '@/shared/ui/Modal.jsx'
import Button from '@/shared/ui/Button.jsx'
import Input from '@/shared/ui/Input.jsx'
import Chip from '@/shared/ui/Chip.jsx'
import { Button as TriggerButton } from '@/shared/ui/primitives/button'
import { cn } from '@/shared/lib/utils'

// Date range: filters the list and drives the Excel export. The form mounts
// fresh each time the dialog opens, so it always starts from what is applied.
const RangeForm = ({ value, onApply, onDownload, onClose }) => {
  const [range, setRange] = useState({
    from: value.from || '',
    to: value.to || '',
  })
  const active = Boolean(value.from || value.to)

  const apply = (next) => {
    onApply(next)
    onClose()
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-1.5">
        {presets().map((p) => (
          <Chip
            key={p.label}
            active={range.from === p.from && range.to === p.to}
            onClick={() => setRange({ from: p.from, to: p.to })}
          >
            {p.label}
          </Chip>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-x-3">
        <Input
          label="From"
          type="date"
          value={range.from}
          max={range.to || undefined}
          onChange={(e) => setRange({ ...range, from: e.target.value })}
        />
        <Input
          label="To"
          type="date"
          value={range.to}
          min={range.from || undefined}
          onChange={(e) => setRange({ ...range, to: e.target.value })}
        />
      </div>

      <Button onClick={() => apply(range)}>Apply</Button>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <Button
          variant="outline"
          disabled={!active && !range.from && !range.to}
          onClick={() => apply({ from: '', to: '' })}
        >
          Clear
        </Button>
        <Button variant="outline" onClick={() => onDownload(range)}>
          <IconDownload aria-hidden="true" /> Download
        </Button>
      </div>
    </div>
  )
}

export const DateRangeControl = ({ filters, onApply, onDownload }) => {
  const [open, setOpen] = useState(false)
  const now = new Date()
  const month = monthOf(filters)
  const thisMonth = presets(now)[0]
  const navigationMonth =
    month ??
    (filters.from === thisMonth.from && filters.to === thisMonth.to
      ? { y: now.getFullYear(), m: now.getMonth() }
      : null)
  const nextMonth = navigationMonth
    ? new Date(navigationMonth.y, navigationMonth.m + 1, 1)
    : null
  const canGoForward = Boolean(navigationMonth && nextMonth <= now)

  const stepMonth = (delta) => {
    if (!navigationMonth) {
      if (delta < 0) onApply(monthRange(now.getFullYear(), now.getMonth()))
      return
    }

    const next = new Date(navigationMonth.y, navigationMonth.m + delta, 1)
    if (next > now) onApply({ from: '', to: '' })
    else onApply(monthRange(next.getFullYear(), next.getMonth()))
  }

  return (
    <>
      <div className="inline-flex w-full items-center rounded-full border border-border bg-card p-0.5 sm:w-auto">
        <IconButton
          size="round"
          icon={IconChevronLeft}
          label={navigationMonth ? 'Previous month' : 'Show this month'}
          onClick={() => stepMonth(-1)}
        />
        <TriggerButton
          variant="ghost"
          size="sm"
          className={cn(
            'min-w-0 flex-1 px-2 text-foreground sm:min-w-[9.5rem] sm:flex-none',
            (filters.from || filters.to) && 'bg-accent-soft'
          )}
          onClick={() => setOpen(true)}
        >
          <IconCalendar aria-hidden="true" />
          <span aria-live="polite" aria-atomic="true" className="truncate">
            {dateRangeLabel(filters, now)}
          </span>
        </TriggerButton>
        <IconButton
          size="round"
          icon={IconChevronRight}
          label="Next month"
          disabled={!canGoForward}
          onClick={() => stepMonth(1)}
        />
      </div>
      <Modal
        isOpen={open}
        onClose={() => setOpen(false)}
        icon={IconCalendar}
        title="Date range"
        description="Filter transactions by date, or export the chosen period. No range shows all transactions."
      >
        <RangeForm
          value={filters}
          onApply={onApply}
          onDownload={onDownload}
          onClose={() => setOpen(false)}
        />
      </Modal>
    </>
  )
}
