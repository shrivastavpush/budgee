import { useState } from 'react'
import { IconDelete } from '@/shared/utils/icons'
import { useCategoryNames } from '@/shared/store'
import { pluralize } from '@/shared/utils/plural'
import Button from '@/shared/ui/Button'
import DeleteAlert from '@/shared/ui/DeleteAlert'
import Modal from '@/shared/ui/Modal'
import { SearchableSelect } from '@/shared/ui/primitives/searchable-select'

// Actions for the rows ticked in select mode: change their category/source, or delete
// them (after a confirmation: unlike a single delete there is no Undo).
const BulkBar = ({ count, onDelete, onRecategorize, onDone }) => {
  const [dialog, setDialog] = useState(null) // null | 'delete' | 'category'
  const [category, setCategory] = useState('')
  const [busy, setBusy] = useState(false)
  const names = [
    ...new Set([...useCategoryNames('expense'), ...useCategoryNames('income')]),
  ]

  const run = async (action) => {
    if (busy) return
    setBusy(true)
    try {
      if (await action()) setDialog(null)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="sticky bottom-3 z-10 mx-3 mb-3 flex flex-wrap items-center gap-2 rounded-card bg-foreground px-4 py-3 text-background shadow-lg">
      <span className="mr-auto text-sm font-semibold" aria-live="polite">
        {count === 0 ? 'Select transactions' : `${count} selected`}
      </span>
      <Button
        size="sm"
        variant="outline"
        disabled={count === 0}
        onClick={() => setDialog('category')}
      >
        Change category
      </Button>
      <Button
        size="sm"
        variant="danger"
        disabled={count === 0}
        onClick={() => setDialog('delete')}
      >
        <IconDelete aria-hidden="true" /> Delete
      </Button>
      <Button size="sm" variant="ghost" onClick={onDone}>
        Done
      </Button>

      <Modal
        isOpen={dialog === 'delete'}
        onClose={() => setDialog(null)}
        icon={IconDelete}
        title={`Delete ${pluralize(count, 'transaction')}?`}
      >
        <DeleteAlert
          message="This can't be undone."
          onCancel={() => setDialog(null)}
          onDelete={() => run(onDelete)}
        />
      </Modal>

      <Modal
        isOpen={dialog === 'category'}
        onClose={() => setDialog(null)}
        title="Change category"
        description={`Sets the category (or source, for income) of ${pluralize(count, 'transaction')}.`}
      >
        <div className="space-y-5">
          <SearchableSelect
            label="Category"
            id="bulk-category"
            value={category}
            options={names.map((n) => ({ value: n, label: n }))}
            onChange={setCategory}
            placeholder="Food, rent, salary…"
            allowCustomValue
            noResultsText="No matching categories"
          />
          <Button
            isLoading={busy}
            disabled={!category.trim()}
            onClick={() => run(() => onRecategorize(category.trim()))}
          >
            Apply
          </Button>
        </div>
      </Modal>
    </div>
  )
}

export default BulkBar
