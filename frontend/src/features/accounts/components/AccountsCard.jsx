import { useState } from 'react'
import {
  IconAccounts,
  IconDelete,
  IconEdit,
  IconPlus,
} from '@/shared/utils/icons'
import { errorMessage } from '@/shared/api'
import Money from '@/shared/ui/Money'
import Modal from '@/shared/ui/Modal'
import EmptyState from '@/shared/ui/EmptyState'
import ErrorState from '@/shared/ui/ErrorState'
import IconButton from '@/shared/ui/IconButton'
import CardHeading from '@/shared/ui/CardHeading'
import DeleteAlert from '@/shared/ui/DeleteAlert'
import { Button } from '@/shared/ui/primitives/button'
import { Card } from '@/shared/ui/primitives/card'
import { Skeleton } from '@/shared/ui/primitives/skeleton'
import TrendArea from '@/shared/charts/TrendArea'
import { formatDate } from '@/shared/utils/dateFormat.js'
import { kindLabel } from '../kinds'
import AccountForm from './AccountForm'

// Net worth = what you own minus what you owe, from balances you keep by hand.
const AccountsCard = ({
  accounts,
  netWorth,
  assets,
  liabilities,
  history = [],
  loading,
  error,
  onRetry,
  actions,
}) => {
  const [dialog, setDialog] = useState(null) // { account? }
  const [removing, setRemoving] = useState(null)

  const save = async (values) => {
    const ok = dialog.account
      ? await actions.update(dialog.account.id, values)
      : await actions.create(values)
    if (ok) setDialog(null)
  }

  return (
    <Card data-card>
      <CardHeading
        title="Net worth"
        description="Balances you keep by hand. They don't change your income or expenses"
        action={
          accounts.length > 0 && (
            <Button
              size="sm"
              variant="outline"
              className="shrink-0"
              onClick={() => setDialog({})}
            >
              <IconPlus aria-hidden="true" /> Add
            </Button>
          )
        }
      />

      {loading ? (
        <div className="space-y-4 p-5">
          <Skeleton className="h-12" />
          <Skeleton className="h-12" />
        </div>
      ) : error && accounts.length === 0 ? (
        <ErrorState
          title="Couldn't load your accounts"
          text={errorMessage(error)}
          onRetry={onRetry}
        />
      ) : accounts.length === 0 ? (
        <EmptyState
          icon={IconAccounts}
          title="See everything you own"
          text="Add your bank, cash, cards and loans to see your net worth in one place."
          action={
            <Button size="sm" onClick={() => setDialog({})}>
              <IconPlus aria-hidden="true" /> Add account
            </Button>
          }
        />
      ) : (
        <div className="p-5">
          <p className="text-3xl font-semibold tabular-nums">
            <Money value={netWorth} plain />
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            <Money value={assets} plain /> owned ·{' '}
            <Money value={liabilities} plain /> owed
          </p>
          {history.length >= 2 && history.every((p) => p.netWorth >= 0) && (
            <div className="mt-4">
              <TrendArea
                data={history.map((p) => ({
                  label: formatDate(p.date),
                  amount: p.netWorth,
                }))}
              />
            </div>
          )}
          <ul className="mt-5 divide-y divide-border">
            {accounts.map((a) => (
              <li key={a.id} className="group flex items-center gap-2 py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{a.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {kindLabel(a.kind)}
                  </p>
                </div>
                <p className="text-sm font-semibold tabular-nums">
                  {a.liability && '−'}
                  <Money value={a.balance} plain />
                </p>
                <div className="flex items-center gap-0.5 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-focus-within:opacity-100 [@media(hover:hover)]:group-hover:opacity-100">
                  <IconButton
                    size="sm"
                    icon={IconEdit}
                    label={`Edit ${a.name}`}
                    onClick={() => setDialog({ account: a })}
                  />
                  <IconButton
                    size="sm"
                    icon={IconDelete}
                    tone="danger"
                    label={`Remove ${a.name}`}
                    onClick={() => setRemoving(a)}
                  />
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      <Modal
        isOpen={removing !== null}
        onClose={() => setRemoving(null)}
        icon={IconDelete}
        title="Remove this account?"
      >
        {removing && (
          <DeleteAlert
            name={removing.name}
            consequence="Its balance is only tracked here, so it will be forgotten and your net worth will change."
            onCancel={() => setRemoving(null)}
            onDelete={() => {
              actions.remove(removing.id)
              setRemoving(null)
            }}
          />
        )}
      </Modal>

      <Modal
        isOpen={dialog !== null}
        onClose={() => setDialog(null)}
        icon={IconAccounts}
        title={dialog?.account ? 'Edit account' : 'New account'}
      >
        {dialog && (
          <AccountForm
            key={dialog.account?.id ?? 'new'}
            initial={dialog.account}
            onSubmit={save}
          />
        )}
      </Modal>
    </Card>
  )
}

export default AccountsCard
