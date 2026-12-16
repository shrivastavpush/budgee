import { useEffect, useMemo, useState } from 'react'
import { useShell } from '@/app/shell/ShellContext'
import { useFabAction } from '@/app/shell/useFabAction'
import {
  IconMerge,
  IconPlus,
  IconSell,
  IconDelete,
  IconEdit,
} from '@/shared/utils/icons'
import { errorMessage } from '@/shared/api'
import { BackLink } from '@/shared/ui/NavLinks'
import DeleteAlert from '@/shared/ui/DeleteAlert'
import EmptyState from '@/shared/ui/EmptyState'
import ErrorState from '@/shared/ui/ErrorState'
import IconButton from '@/shared/ui/IconButton'
import ItemIcon from '@/shared/ui/ItemIcon'
import Modal from '@/shared/ui/Modal'
import PageHeader from '@/shared/ui/PageHeader'
import SegmentedControl from '@/shared/ui/SegmentedControl'
import SearchField from '@/shared/ui/SearchField'
import { ChartCardSkeleton, ListCardSkeleton } from '@/shared/ui/skeletons'
import { NO_MATCH } from '@/shared/ui/copy'
import { Button } from '@/shared/ui/primitives/button'
import {
  Card,
  CardContent,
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
  const { refreshKey } = useShell()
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
  useFabAction('Add category', () => setDialog({ kind: 'edit' }))

  useEffect(() => {
    fetchCategories()
  }, [fetchCategories, refreshKey])

  const ofType = useMemo(
    () => items.filter((c) => c.type === type),
    [items, type]
  )
  const [query, setQuery] = useState('')
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase()
    return q ? ofType.filter((c) => c.name.toLowerCase().includes(q)) : ofType
  }, [ofType, query])
  const inUse = ofType.filter((c) => c.count > 0).length
  const transactions = ofType.reduce((t, c) => t + c.count, 0)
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
      <BackLink to="/settings">Settings</BackLink>
      <PageHeader
        title="Categories"
        description="Name, colour and emoji for what you earn and spend."
        actions={
          <>
            <SegmentedControl
              label="Category type"
              options={TYPES}
              value={type}
              onChange={setType}
              className="min-w-0 flex-1 sm:w-56 sm:flex-none"
            />
            <Button
              size="sm"
              className="shrink-0"
              onClick={() => setDialog({ kind: 'edit' })}
            >
              <IconPlus aria-hidden="true" /> New category
            </Button>
          </>
        }
      />

      {loading ? (
        <div className="grid grid-cols-1 gap-6 tablet-wide:grid-cols-12 tablet-wide:items-start tablet-wide:gap-8">
          <div className="tablet-wide:col-span-5">
            <ChartCardSkeleton title="Overview" description="Your categories" />
          </div>
          <div className="tablet-wide:col-span-7">
            <ListCardSkeleton
              rows={10}
              title="Categories"
              description="A to Z"
            />
          </div>
        </div>
      ) : error && items.length === 0 ? (
        <Card data-card>
          <ErrorState
            title="Couldn't load categories"
            text={errorMessage(error)}
            onRetry={fetchCategories}
          />
        </Card>
      ) : (
        // Same shape as Transactions and Recurring: summary left, list right.
        <div className="grid grid-cols-1 gap-6 tablet-wide:grid-cols-12 tablet-wide:items-start tablet-wide:gap-8">
          <div className="tablet-wide:sticky tablet-wide:top-24 tablet-wide:col-span-5">
            <Card data-card>
              <CardHeader>
                <div>
                  <CardDescription>
                    {type === 'expense'
                      ? 'Expense categories'
                      : 'Income sources'}
                  </CardDescription>
                  <p className="type-figure mt-1">{ofType.length}</p>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-baseline justify-between text-sm">
                  <span className="text-muted-foreground">In use</span>
                  <span className="font-semibold">{inUse}</span>
                </div>
                <div className="flex items-baseline justify-between text-sm">
                  <span className="text-muted-foreground">Not used yet</span>
                  <span className="font-semibold">{ofType.length - inUse}</span>
                </div>
                <div className="flex items-baseline justify-between border-t border-border pt-3 text-sm">
                  <span className="text-muted-foreground">Transactions</span>
                  <span className="font-medium">{transactions}</span>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="min-w-0 tablet-wide:col-span-7">
            <Card data-card className="overflow-hidden">
              <CardHeader className="pb-3">
                <div>
                  <CardTitle>All categories</CardTitle>
                  <CardDescription>
                    {query.trim() ? `${shown.length} matching` : 'A to Z'}
                  </CardDescription>
                </div>
              </CardHeader>
              <div className="flex flex-wrap items-center gap-2 px-5 pb-3">
                <SearchField
                  className="relative min-w-40 flex-1"
                  label="Search categories"
                  placeholder="Search categories…"
                  value={query}
                  onChange={setQuery}
                />
              </div>
              {ofType.length === 0 ? (
                <EmptyState
                  icon={IconSell}
                  title="No categories yet"
                  text="They appear as you add transactions, or create your own right here."
                  action={
                    <Button
                      size="sm"
                      onClick={() => setDialog({ kind: 'edit' })}
                    >
                      <IconPlus aria-hidden="true" /> New category
                    </Button>
                  }
                />
              ) : shown.length === 0 ? (
                <EmptyState
                  icon={IconSell}
                  title={NO_MATCH.title}
                  text={NO_MATCH.text}
                />
              ) : (
                <ul className="divide-y divide-border">
                  {shown.map((c) => (
                    <li
                      key={c.id}
                      className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-muted/50"
                    >
                      <ItemIcon name={c.name} type={c.type} />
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
          </div>
        </div>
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
