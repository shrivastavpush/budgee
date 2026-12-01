import { useState } from 'react'
import {
  LuCalendarDays,
  LuDownload,
  LuWalletMinimal,
} from '@/shared/utils/icons'
import { presets } from '@/shared/utils/dateRange'
import Modal from './Modal'
import Button from './Button'
import Input from './Input'
import Chip from './Chip'
import { Button as TriggerButton } from '@/shared/ui/primitives/button'

// Date range: filters the list/chart and drives the Excel export. The form mounts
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
          <LuDownload aria-hidden="true" /> Download
        </Button>
      </div>
    </div>
  )
}

export const RangeModal = ({ filters, onApply, onDownload, active }) => {
  const [open, setOpen] = useState(false)
  return (
    <>
      <TriggerButton
        variant={active ? 'default' : 'outline'}
        size="sm"
        onClick={() => setOpen(true)}
      >
        <LuCalendarDays aria-hidden="true" /> Date range
      </TriggerButton>
      <Modal
        isOpen={open}
        onClose={() => setOpen(false)}
        icon={LuCalendarDays}
        title="Date range"
        description="Show a period on screen or export it to Excel. Leave empty for everything."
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

const AmountForm = ({ value, onApply, onClose }) => {
  const [amount, setAmount] = useState({
    min: value.min || '',
    max: value.max || '',
  })
  const active = Boolean(value.min || value.max)
  const apply = (next) => {
    onApply(next)
    onClose()
  }
  return (
    <div>
      <div className="grid grid-cols-2 gap-x-3">
        <Input
          label="Min (₹)"
          type="number"
          inputMode="decimal"
          min="0"
          value={amount.min}
          onChange={(e) => setAmount({ ...amount, min: e.target.value })}
        />
        <Input
          label="Max (₹)"
          type="number"
          inputMode="decimal"
          min="0"
          value={amount.max}
          onChange={(e) => setAmount({ ...amount, max: e.target.value })}
        />
      </div>
      <Button onClick={() => apply(amount)}>Apply</Button>
      <Button
        className="mt-3"
        variant="outline"
        disabled={!active && !amount.min && !amount.max}
        onClick={() => apply({ min: '', max: '' })}
      >
        Reset
      </Button>
    </div>
  )
}

export const AmountModal = ({ filters, onApply, active }) => {
  const [open, setOpen] = useState(false)
  return (
    <>
      <TriggerButton
        variant={active ? 'default' : 'outline'}
        size="sm"
        onClick={() => setOpen(true)}
      >
        Amount
      </TriggerButton>
      <Modal
        isOpen={open}
        onClose={() => setOpen(false)}
        icon={LuWalletMinimal}
        title="Amount range"
        description="Only show transactions between these amounts."
      >
        <AmountForm
          value={filters}
          onApply={onApply}
          onClose={() => setOpen(false)}
        />
      </Modal>
    </>
  )
}
