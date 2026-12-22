import { useState } from 'react'
import Button from '@/shared/ui/Button'
import { TextField } from '@/shared/ui/primitives/text-field'
import { SearchableSelect } from '@/shared/ui/primitives/searchable-select'
import { KINDS } from '../kinds'

// Create or edit an account: a name, a type and the current balance.
const AccountForm = ({ initial, onSubmit }) => {
  const [values, setValues] = useState({
    name: initial?.name ?? '',
    kind: initial?.kind ?? 'bank',
    balance: initial?.balance ?? '',
  })
  const [saving, setSaving] = useState(false)
  const set = (key) => (e) =>
    setValues((v) => ({ ...v, [key]: e.target.value }))
  const owed = KINDS.find((k) => k.value === values.kind)?.liability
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
        label="Name"
        id="account-name"
        placeholder="HDFC savings, wallet…"
        maxLength={100}
        value={values.name}
        onChange={set('name')}
      />
      <SearchableSelect
        label="Type"
        id="account-kind"
        searchable={false}
        value={values.kind}
        options={KINDS}
        onChange={(kind) => setValues((v) => ({ ...v, kind }))}
      />
      <TextField
        label={owed ? 'Amount owed (₹)' : 'Balance (₹)'}
        id="account-balance"
        type="number"
        inputMode="decimal"
        min="0"
        step="0.01"
        placeholder="e.g. 25000"
        value={values.balance}
        onChange={set('balance')}
      />
      <Button type="submit" isLoading={saving}>
        {initial ? 'Save account' : 'Add account'}
      </Button>
    </form>
  )
}

export default AccountForm
