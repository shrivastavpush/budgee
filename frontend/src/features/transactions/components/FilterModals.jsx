import { useState } from 'react'
import { IconCalendar, IconDownload } from '@/shared/utils/icons'
import { presets } from '@/shared/utils/dateRange'
import Modal from '@/shared/ui/Modal.jsx'
import Button from '@/shared/ui/Button.jsx'
import Input from '@/shared/ui/Input.jsx'
import Chip from '@/shared/ui/Chip.jsx'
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
          <IconDownload aria-hidden="true" /> Download
        </Button>
      </div>
    </div>
  )
}

export const RangeModal = ({
  filters,
  onApply,
  onDownload,
  active,
  className,
}) => {
  const [open, setOpen] = useState(false)
  return (
    <>
      <TriggerButton
        variant={active ? 'default' : 'outline'}
        size="sm"
        className={className}
        onClick={() => setOpen(true)}
      >
        <IconCalendar aria-hidden="true" /> Date range
      </TriggerButton>
      <Modal
        isOpen={open}
        onClose={() => setOpen(false)}
        icon={IconCalendar}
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
