import { useEffect, useMemo, useState } from 'react'
import {
  IconMerge,
  IconPlus,
  IconSell,
  IconDelete,
  IconEdit,
} from '@/shared/utils/icons'
import { errorMessage } from '@/shared/utils/errorMessage'
import DeleteAlert from '@/shared/ui/DeleteAlert'
import EmptyState from '@/shared/ui/EmptyState'
import ErrorState from '@/shared/ui/ErrorState'
import IconButton from '@/shared/ui/IconButton'
import ItemIcon from '@/shared/ui/ItemIcon'
import Modal from '@/shared/ui/Modal'
import PageHeader from '@/shared/ui/PageHeader'
import SegmentedControl from '@/shared/ui/SegmentedControl'
import { ListCardSkeleton } from '@/shared/ui/skeletons'
import { Button } from '@/shared/ui/primitives/button'
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/ui/primitives/card'
import { useCategories } from '../hooks/useCategories'
import CategoryForm from '../components/CategoryForm'
import MergeForm from '../components/MergeForm'

const TYPES = [
  { value: 'expense', label: 'Expense' },
  { value: 'income', label: 'Income' },
]

const Categories = () => {
  const {
    items,
    loading,
    error,
    fetchCategories,
    create,
    update,
    merge,
    remove,
  } = useCategories()
  const [type, setType] = useState('expense')
  const [dialog, setDialog] = useState(null) // { kind: 'edit' | 'merge' | 'delete', item? }

  useEffect(() => {
    fetchCategories()
  }, [fetchCategories])

  const ofType = useMemo(
    () => items.filter((c) => c.type === type),
    [items, type]
  )
  // Keep the dialog's content mounted while the sheet animates out (no mid-exit collapse).
  const close = () => setDialog((d) => d && { ...d, closing: true })

  const save = async (values) => {
    const item = dialog?.item
    const ok = item
      ? await update(item.id, values, {
          renamed: values.name !== item.name,
        })
      : await create({ type, ...values })
    if (ok) close()
  }

  return (
    <div className="space-y-6 lg:space-y-8">
      <PageHeader
        title="Categories"
        description="Name, colour and emoji for what you earn and spend."
        actions={
          <Button
            size="sm"
            className="w-full sm:w-auto"
            onClick={() => setDialog({ kind: 'edit' })}
          >
            <IconPlus aria-hidden="true" /> New category
          </Button>
        }
      />

      <SegmentedControl
        label="Category type"
        options={TYPES}
        value={type}
        onChange={setType}
      />

      {loading ? (
        <ListCardSkeleton title="Categories" description="A to Z" />
      ) : error && items.length === 0 ? (
        <Card data-card>
          <ErrorState
            title="Couldn't load categories"
            text={errorMessage(error)}
            onRetry={fetchCategories}
          />
        </Card>
      ) : (
        <Card data-card className="overflow-hidden">
          <CardHeader className="pb-3">
            <div>
              <CardTitle>
                {type === 'expense' ? 'Expense categories' : 'Income sources'}
              </CardTitle>
              <CardDescription>
                {ofType.length} in total, A to Z
              </CardDescription>
            </div>
          </CardHeader>
          {ofType.length === 0 ? (
            <EmptyState
              icon={IconSell}
              title="No categories yet"
              text="Add one here, or just type a new name when you add a transaction."
              action={
                <Button size="sm" onClick={() => setDialog({ kind: 'edit' })}>
                  <IconPlus aria-hidden="true" /> New category
                </Button>
              }
            />
          ) : (
            <ul className="divide-y divide-border">
              {ofType.map((c) => (
                <li
                  key={c.id}
                  className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-muted/50"
                >
                  <ItemIcon name={c.name} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{c.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {c.count === 0
                        ? 'Not used yet'
                        : `${c.count} transaction${c.count === 1 ? '' : 's'}`}
                    </p>
                  </div>
                  <div className="flex items-center">
                    <IconButton
                      icon={IconEdit}
                      label={`Edit ${c.name}`}
                      onClick={() => setDialog({ kind: 'edit', item: c })}
                    />
                    <IconButton
                      icon={IconMerge}
                      label={`Merge ${c.name} into another category`}
                      disabled={ofType.length < 2}
                      onClick={() => setDialog({ kind: 'merge', item: c })}
                    />
                    <IconButton
                      icon={IconDelete}
                      tone="danger"
                      label={`Delete ${c.name}`}
                      title={
                        c.count > 0
                          ? 'In use. Merge it into another category to remove it.'
                          : undefined
                      }
                      disabled={c.count > 0}
                      onClick={() => setDialog({ kind: 'delete', item: c })}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}

      <Modal
        isOpen={dialog?.kind === 'edit' && !dialog.closing}
        onClose={close}
        icon={IconSell}
        title={dialog?.item ? 'Edit category' : 'New category'}
        description={
          dialog?.item
            ? 'Renaming also updates past transactions and the budget.'
            : 'It shows up when you add a transaction or a budget.'
        }
      >
        {dialog?.kind === 'edit' && (
          <CategoryForm
            key={dialog.item?.id ?? 'new'}
            initial={dialog.item}
            onSubmit={save}
          />
        )}
      </Modal>

      <Modal
        isOpen={dialog?.kind === 'merge' && !dialog.closing}
        onClose={close}
        icon={IconMerge}
        title="Merge category"
      >
        {dialog?.kind === 'merge' && (
          <MergeForm
            source={dialog.item}
            options={ofType.filter((c) => c.id !== dialog.item.id)}
            onSubmit={async (into) => {
              if (await merge(dialog.item.id, into)) close()
            }}
          />
        )}
      </Modal>

      <Modal
        isOpen={dialog?.kind === 'delete' && !dialog.closing}
        onClose={close}
        icon={IconDelete}
        title="Delete category"
      >
        {dialog?.kind === 'delete' && (
          <DeleteAlert
            message={`Delete "${dialog.item.name}"? You can add it again any time.`}
            onDelete={async () => {
              if (await remove(dialog.item.id)) close()
            }}
            onCancel={close}
          />
        )}
      </Modal>
    </div>
  )
}

export default Categories
