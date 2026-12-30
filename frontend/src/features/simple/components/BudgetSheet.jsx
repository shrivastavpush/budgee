import { useState } from 'react'
import Modal from '@/shared/ui/Modal'
import Money from '@/shared/ui/Money'
import Button from '@/shared/ui/Button'
import { TextField } from '@/shared/ui/primitives/text-field'
import { IconGoal } from '@/shared/utils/icons'
import { localDate } from '@/shared/utils/dateRange'
import { formatDate } from '@/shared/utils/dateFormat'

const defaults = () => ({
  amount: '',
  startDate: localDate(),
  endDate: localDate(29),
})

// 'YYYY-MM-DD' as a local date (new Date(str) would read it as UTC).
const day = (str) => {
  const [y, m, d] = str.split('-').map(Number)
  return formatDate(new Date(y, m - 1, d), 'short')
}

const Stat = ({ label, children }) => (
  <div className="rounded-control bg-surface-container px-4 py-3">
    <p className="text-xs text-muted-foreground">{label}</p>
    <p className="mt-0.5 text-lg font-semibold">{children}</p>
  </div>
)

// The period budget: how much is left, for how long, and where to change it.
const BudgetSheet = ({ open, onClose, allowance, onSave, onClear }) => {
  const set = allowance?.configured
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState(() => defaults())
  const [saving, setSaving] = useState(false)
  const showForm = !set || editing

  const startEdit = () => {
    setForm(
      set
        ? {
            amount: String(allowance.budget),
            startDate: allowance.startDate,
            endDate: allowance.endDate,
          }
        : defaults()
    )
    setEditing(true)
  }
  const close = () => {
    setEditing(false)
    onClose()
  }
  const submit = async (e) => {
    e.preventDefault()
    if (saving) return
    setSaving(true)
    try {
      if (await onSave(form)) close()
    } finally {
      setSaving(false)
    }
  }
  const field = (key) => ({
    value: form[key],
    onChange: (e) => setForm((f) => ({ ...f, [key]: e.target.value })),
  })
  return (
    <Modal
      isOpen={open}
      onClose={close}
      icon={IconGoal}
      title="Budget"
      description={
        set
          ? `${day(allowance.startDate)} to ${day(allowance.endDate)}`
          : 'How much should last, and until when?'
      }
    >
      {showForm ? (
        <form onSubmit={submit} className="space-y-4">
          <TextField
            label="Amount (₹)"
            id="allowance-amount"
            type="number"
            inputMode="decimal"
            min="0.01"
            step="0.01"
            placeholder="e.g. 15000"
            {...field('amount')}
          />
          <div className="grid grid-cols-2 gap-3">
            <TextField
              label="From"
              id="allowance-start"
              type="date"
              {...field('startDate')}
            />
            <TextField
              label="Until"
              id="allowance-end"
              type="date"
              {...field('endDate')}
            />
          </div>
          <Button type="submit" isLoading={saving}>
            Save budget
          </Button>
        </form>
      ) : (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Stat label="Left">
              <Money value={allowance.left} plain />
            </Stat>
            <Stat label="Spent">
              <Money value={allowance.spent} plain />
            </Stat>
            <Stat label="Budget">
              <Money value={allowance.budget} plain />
            </Stat>
            <Stat label="Days left">{allowance.daysLeft}</Stat>
          </div>
          <div className="grid grid-cols-2 gap-3 pt-2">
            <Button variant="outline" onClick={startEdit}>
              Edit
            </Button>
            <Button
              variant="danger"
              onClick={async () => {
                if (await onClear()) close()
              }}
            >
              Remove
            </Button>
          </div>
        </div>
      )}
    </Modal>
  )
}

export default BudgetSheet
