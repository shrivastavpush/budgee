import { useState } from 'react'
import Button from '@/shared/ui/Button'
import { SearchableSelect } from '@/shared/ui/primitives/searchable-select'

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
        <SearchableSelect
          label="Merge into"
          id="merge-into"
          value={into}
          options={options.map((c) => ({ value: String(c.id), label: c.name }))}
          onChange={setInto}
          placeholder="Choose a category"
          noResultsText="No matching categories"
        />
      </div>
      <Button type="submit" isLoading={saving} disabled={!into}>
        Merge
      </Button>
    </form>
  )
}

export default MergeForm
