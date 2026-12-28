import { useState } from 'react'
import Button from '@/shared/ui/Button'
import { TextField } from '@/shared/ui/primitives/text-field'
import { localDate } from '@/shared/utils/dateRange'
import { useDevice } from '@/app/device/DeviceContext'

// Create or edit a goal: a name, a target and an optional target date.
export const GoalForm = ({ initial, onSubmit }) => {
  const [values, setValues] = useState({
    name: initial?.name ?? '',
    target: initial?.target ?? '',
    deadline: initial?.deadline ?? '',
  })
  const [saving, setSaving] = useState(false)
  const set = (key) => (e) =>
    setValues((v) => ({ ...v, [key]: e.target.value }))
  const submit = async (e) => {
    e.preventDefault()
    if (saving) return
    setSaving(true)
    try {
      await onSubmit(values)
    } finally {
      setSaving(false)
    }
  }
  return (
    <form onSubmit={submit} className="space-y-5">
      <TextField
        label="Goal"
        id="goal-name"
        placeholder="Goa trip, new laptop…"
        maxLength={100}
        value={values.name}
        onChange={set('name')}
      />
      <TextField
        label="Target (₹)"
        id="goal-target"
        type="number"
        inputMode="decimal"
        min="0.01"
        step="0.01"
        placeholder="e.g. 30000"
        value={values.target}
        onChange={set('target')}
      />
      <TextField
        label="Target date (optional)"
        id="goal-deadline"
        type="date"
        min={initial ? undefined : localDate()}
        value={values.deadline}
        onChange={set('deadline')}
      />
      <Button type="submit" isLoading={saving}>
        {initial ? 'Save goal' : 'Add goal'}
      </Button>
    </form>
  )
}

// Set money aside for a goal, or take some back.
export const MoveForm = ({ action, onSubmit }) => {
  const { isTouch } = useDevice()
  const [amount, setAmount] = useState('')
  const [saving, setSaving] = useState(false)
  const submit = async (e) => {
    e.preventDefault()
    if (saving) return
    setSaving(true)
    try {
      await onSubmit(amount)
    } finally {
      setSaving(false)
    }
  }
  return (
    <form onSubmit={submit} className="space-y-5">
      <TextField
        label="Amount (₹)"
        id="goal-amount"
        type="number"
        inputMode="decimal"
        min="0.01"
        step="0.01"
        autoFocus={!isTouch}
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
      />
      <Button type="submit" isLoading={saving}>
        {action === 'withdraw' ? 'Take out' : 'Add money'}
      </Button>
    </form>
  )
}
