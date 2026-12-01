import { useState } from 'react'
import Button from '@/shared/ui/Button'
import { Label } from '@/shared/ui/primitives/label'
import { Select } from '@/shared/ui/primitives/select'

// Pick the category that absorbs this one. Same type only (the API enforces it too).
const MergeForm = ({ source, options, onSubmit }) => {
  const [into, setInto] = useState('')
  const [saving, setSaving] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    if (!into || saving) return
    setSaving(true)
    try {
      await onSubmit(into)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <p className="text-sm text-muted-foreground">
        Every transaction (and the budget) in “{source.name}” moves to the
        category you pick, and “{source.name}” is removed. This can't be undone.
      </p>
      <div>
        <Label htmlFor="merge-into" className="mb-2">
          Merge into
        </Label>
        <Select
          id="merge-into"
          value={into}
          onChange={(e) => setInto(e.target.value)}
        >
          <option value="">Choose a category…</option>
          {options.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
      </div>
      <Button type="submit" isLoading={saving} disabled={!into}>
        Merge
      </Button>
    </form>
  )
}

export default MergeForm
