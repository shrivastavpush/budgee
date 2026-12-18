import { useState } from 'react'
import { IconX } from '@/shared/utils/icons'
import Modal from '@/shared/ui/Modal.jsx'
import Button from '@/shared/ui/Button.jsx'
import Input from '@/shared/ui/Input.jsx'
import Chip from '@/shared/ui/Chip.jsx'
import { notify } from '@/shared/utils/notify.js'
import { activeChips, rangeProblem } from '../activeFilters'

// Amount range form; mounts fresh each time the dialog opens.
const AmountForm = ({ value, onApply, onClose }) => {
  const [range, setRange] = useState({
    min: value.min ?? '',
    max: value.max ?? '',
  })
  const submit = (e) => {
    e.preventDefault()
    const problem = rangeProblem(range.min, range.max)
    if (problem) return notify.error(problem)
    onApply({ min: String(range.min).trim(), max: String(range.max).trim() })
    onClose()
  }
  return (
    <form onSubmit={submit}>
      <div className="grid grid-cols-2 gap-x-3">
        <Input
          label="At least (₹)"
          type="number"
          inputMode="decimal"
          min="0"
          step="0.01"
          value={range.min}
          onChange={(e) => setRange({ ...range, min: e.target.value })}
        />
        <Input
          label="At most (₹)"
          type="number"
          inputMode="decimal"
          min="0"
          step="0.01"
          value={range.max}
          onChange={(e) => setRange({ ...range, max: e.target.value })}
        />
      </div>
      <Button type="submit">Apply</Button>
      <Button
        className="mt-3"
        variant="outline"
        disabled={range.min === '' && range.max === ''}
        onClick={() => {
          onApply({ min: '', max: '' })
          onClose()
        }}
      >
        Clear
      </Button>
    </form>
  )
}

// What is narrowing the list, as chips you can tap to remove, plus the amount filter.
const ActiveFilters = ({ filters, tripName, onRemove, onApply }) => {
  const [open, setOpen] = useState(false)
  const chips = activeChips(filters, tripName)
  const hasAmount = chips.some((c) => c.key === 'amount')
  return (
    <div className="flex flex-wrap items-center gap-2 px-5 pb-3">
      {chips.map((c) => (
        <Chip
          key={c.key}
          active
          aria-label={`Remove filter ${c.label}`}
          aria-pressed={undefined} // a remove button, not a toggle
          onClick={() => onRemove(c.clear)}
        >
          {c.label}
          <IconX aria-hidden="true" className="ml-1.5 text-xs" />
        </Chip>
      ))}
      {!hasAmount && <Chip onClick={() => setOpen(true)}>Amount</Chip>}
      {hasAmount && <Chip onClick={() => setOpen(true)}>Edit amount</Chip>}
      <Modal
        isOpen={open}
        onClose={() => setOpen(false)}
        title="Amount"
        description="Only show transactions within a range. Leave a side empty for no limit."
      >
        <AmountForm
          value={filters}
          onApply={onApply}
          onClose={() => setOpen(false)}
        />
      </Modal>
    </div>
  )
}

export default ActiveFilters
