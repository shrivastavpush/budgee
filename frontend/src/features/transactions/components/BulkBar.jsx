import { useState } from 'react'
import { createPortal } from 'react-dom'
import { IconDelete } from '@/shared/utils/icons'
import { useDevice } from '@/app/device/DeviceContext'
import { useCategoryNames } from '@/shared/store'
import { pluralize } from '@/shared/utils/plural'
import Button from '@/shared/ui/Button'
import { Button as BarButton } from '@/shared/ui/primitives/button'
import DeleteAlert from '@/shared/ui/DeleteAlert'
import Modal from '@/shared/ui/Modal'
import { SearchableSelect } from '@/shared/ui/primitives/searchable-select'

// Actions for the rows ticked in select mode: change their category/source, or delete
// them (after a confirmation: unlike a single delete there is no Undo).
const BulkBar = ({ count, onDelete, onRecategorize, onDone }) => {
  const { layout } = useDevice()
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

  // Fixed to the screen (not inside the list card, which clips it), so it is always
  // visible while rows are ticked, above the phone tab bar.
  return createPortal(
    <div
      className={`fixed inset-x-3 z-40 mx-auto flex max-w-md flex-wrap items-center gap-2 rounded-card border border-border bg-card px-4 py-3 text-foreground shadow-float ${
        layout === 'tabs'
          ? 'bottom-[calc(6rem+env(safe-area-inset-bottom))]'
          : 'bottom-4'
      }`}
    >
      <span className="mr-auto text-sm font-semibold" aria-live="polite">
        {count === 0 ? 'Select transactions' : `${count} selected`}
      </span>
      <BarButton
        size="sm"
        variant="outline"
        disabled={count === 0}
        onClick={() => setDialog('category')}
      >
        Change category
      </BarButton>
      <BarButton
        size="sm"
        variant="destructive"
        disabled={count === 0}
        onClick={() => setDialog('delete')}
      >
        <IconDelete aria-hidden="true" /> Delete
      </BarButton>
      <BarButton size="sm" variant="ghost" onClick={onDone}>
        Done
      </BarButton>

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
    </div>,
    document.body
  )
}

export default BulkBar
