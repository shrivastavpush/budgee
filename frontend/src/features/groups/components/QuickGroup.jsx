import { useState } from 'react'
import { api, API_PATHS } from '@/shared/api'
import { clearDashboardCache, refreshGroups } from '@/shared/store'
import { act } from '@/shared/utils/notify.js'
import Button from '@/shared/ui/Button'
import SegmentedControl from '@/shared/ui/SegmentedControl'
import { TextField } from '@/shared/ui/primitives/text-field'

const KINDS = [
  { value: 'trip', label: 'Trip' },
  { value: 'group', label: 'Group' },
]

// Create a trip or group without leaving the add-transaction form.
const QuickGroup = ({ onCreated, onCancel }) => {
  const [name, setName] = useState('')
  const [kind, setKind] = useState('trip')
  const [saving, setSaving] = useState(false)

  const create = async () => {
    if (saving || !name.trim()) return
    setSaving(true)
    const { ok, data } = await act(
      () => api.post(API_PATHS.GROUP.CREATE, { name: name.trim(), kind }),
      { success: 'Created', failure: "Couldn't create it" }
    )
    setSaving(false)
    if (!ok) return
    clearDashboardCache()
    await refreshGroups()
    onCreated(data.data.id)
  }

  return (
    <div className="space-y-3 rounded-control border border-border p-3">
      <TextField
        label="New trip or group"
        id="quick-group-name"
        type="text"
        maxLength={60}
        placeholder="Goa trip"
        value={name}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault() // don't submit the transaction form
            create()
          }
        }}
      />
      <SegmentedControl
        label="Kind"
        options={KINDS}
        value={kind}
        onChange={setKind}
      />
      <div className="flex gap-2">
        <Button
          type="button"
          onClick={create}
          isLoading={saving}
          disabled={!name.trim()}
        >
          Create
        </Button>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </div>
  )
}

export default QuickGroup
