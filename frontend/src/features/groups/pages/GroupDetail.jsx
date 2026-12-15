import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useShell } from '@/app/shell/ShellContext'
import QuickAddDialog from '@/app/shell/QuickAddDialog'
import { IconDelete, IconEdit, IconPlus, IconTrip } from '@/shared/utils/icons'
import { api, API_PATHS, errorMessage } from '@/shared/api'
import { invalidateDashboard } from '@/shared/store'
import { act } from '@/shared/utils/notify.js'
import { BackLink } from '@/shared/ui/NavLinks'
import DeleteAlert from '@/shared/ui/DeleteAlert'
import EmptyState from '@/shared/ui/EmptyState'
import ErrorState from '@/shared/ui/ErrorState'
import Modal from '@/shared/ui/Modal'
import { StatGrid } from '@/shared/ui/Summary'
import { countLabel } from '@/shared/ui/summaryUtils'
import BreakdownList from '@/shared/ui/BreakdownList'
import BiggestList from '@/shared/ui/BiggestList'
import IconButton from '@/shared/ui/IconButton'
import { Skeleton } from '@/shared/ui/primitives/skeleton'
import { CardSkeleton } from '@/shared/ui/skeletons'
import { Button } from '@/shared/ui/primitives/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/ui/primitives/card'
import TransactionList from '@/features/transactions/components/TransactionList'
import { useGroups } from '../hooks/useGroups'
import { useGroupDetail } from '../hooks/useGroupDetail'
import { groupSubtitle } from '../utils'
import GroupForm from '../components/GroupForm'
import GroupIcon from '../components/GroupIcon'

const kindOf = (raw) => ('category' in raw ? 'expense' : 'income')
const PATHS = {
  expense: {
    update: API_PATHS.EXPENSE.UPDATE_EXPENSE,
    remove: API_PATHS.EXPENSE.DELETE_EXPENSE,
  },
  income: {
    update: API_PATHS.INCOME.UPDATE_INCOME,
    remove: API_PATHS.INCOME.DELETE_INCOME,
  },
}

const Breakdown = ({ title, description, rows, total, type }) => (
  <Card data-card>
    <CardHeader className="pb-3">
      <div>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </div>
    </CardHeader>
    <CardContent>
      <BreakdownList rows={rows} total={total} type={type} />
    </CardContent>
  </Card>
)

const GroupView = ({ id }) => {
  const navigate = useNavigate()
  const { openQuickAdd, refreshKey } = useShell()
  const { data, loading, error, missing, refresh } = useGroupDetail(id)
  const { update, remove } = useGroups()
  const [dialog, setDialog] = useState(null) // 'edit' | 'delete'
  const [editing, setEditing] = useState(null) // a transaction row
  const [deleting, setDeleting] = useState(null) // a transaction item

  useEffect(() => {
    refresh()
  }, [refresh, refreshKey])

  const group = data?.group

  // Edits and deletes go straight to the API, then the page reloads.
  const saveTransaction = async (values) => {
    const kind = kindOf(editing)
    const { ok } = await act(
      () => api.patch(PATHS[kind].update(editing._id), values),
      {
        success: 'Transaction updated',
        failure: "Couldn't update the transaction",
      }
    )
    if (ok) {
      invalidateDashboard()
      setEditing(null)
      refresh()
    }
    return ok
  }
  const deleteTransaction = async () => {
    const kind = deleting.type
    const { ok } = await act(
      () => api.delete(PATHS[kind].remove(deleting.id)),
      {
        success: 'Transaction deleted',
        failure: "Couldn't delete the transaction",
      }
    )
    if (ok) {
      invalidateDashboard()
      setDeleting(null)
      refresh()
    }
  }

  if (missing) {
    return (
      <Card data-card>
        <EmptyState
          icon={IconTrip}
          title="We can't find that trip or group"
          text="It may have been deleted."
          action={<BackLink to="/groups">Trips &amp; groups</BackLink>}
        />
      </Card>
    )
  }
  if (loading && !data) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-40" />
        <CardSkeleton className="h-[420px]" />
        <CardSkeleton className="h-64" />
      </div>
    )
  }
  if (error && !data) {
    return (
      <Card data-card>
        <ErrorState
          title="Couldn't load this trip or group"
          text={errorMessage(error)}
          onRetry={refresh}
        />
      </Card>
    )
  }
  if (!group) return null

  return (
    <div className="space-y-6 lg:space-y-8">
      <BackLink to="/groups">Trips &amp; groups</BackLink>

      <Card data-card className="p-5 sm:p-6">
        <div className="flex items-start gap-3 sm:gap-4">
          <GroupIcon group={group} size="lg" />
          <div className="min-w-0 flex-1">
            <h1 className="type-headline truncate">{group.name}</h1>
            <p className="text-sm text-muted-foreground">
              {groupSubtitle(group)}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <IconButton
              icon={IconEdit}
              label={`Edit ${group.name}`}
              onClick={() => setDialog('edit')}
            />
            <IconButton
              icon={IconDelete}
              tone="danger"
              label={`Delete ${group.name}`}
              onClick={() => setDialog('delete')}
            />
          </div>
        </div>

        <div className="mt-5">
          <StatGrid
            income={group.income}
            expense={group.expense}
            net={group.net}
          />
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          {countLabel(group.count)}
        </p>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:flex">
          <Button onClick={() => openQuickAdd('expense', group.id)}>
            <IconPlus aria-hidden="true" /> Add expense
          </Button>
          <Button
            variant="outline"
            onClick={() => openQuickAdd('income', group.id)}
          >
            <IconPlus aria-hidden="true" /> Add income
          </Button>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-6 tablet-wide:grid-cols-12 tablet-wide:items-start tablet-wide:gap-8">
        <div className="space-y-6 tablet-wide:col-span-5 lg:space-y-8">
          {group.expenseByCategory.length > 0 && (
            <Breakdown
              title="Where it went"
              description="Spending by category"
              type="expense"
              rows={group.expenseByCategory}
              total={group.expense}
            />
          )}
          {group.biggest?.length > 0 && (
            <Card data-card>
              <CardHeader className="pb-3">
                <div>
                  <CardTitle>Biggest expenses</CardTitle>
                  <CardDescription>The largest three</CardDescription>
                </div>
              </CardHeader>
              <CardContent>
                <BiggestList rows={group.biggest} />
              </CardContent>
            </Card>
          )}
          {group.incomeBySource.length > 0 && (
            <Breakdown
              title="Where it came from"
              description="Income by source"
              type="income"
              rows={group.incomeBySource}
              total={group.income}
            />
          )}
        </div>

        <Card
          data-card
          className="min-w-0 overflow-hidden tablet-wide:col-span-7"
        >
          <CardHeader className="pb-3">
            <div>
              <CardTitle>Transactions</CardTitle>
              <CardDescription>
                {data.total > data.items.length
                  ? `Latest ${data.items.length} of ${data.total}`
                  : `Everything tagged to this ${group.kind}`}
              </CardDescription>
            </div>
          </CardHeader>
          <TransactionList
            items={data.items}
            onEdit={setEditing}
            onDelete={(itemId) =>
              setDeleting(data.items.find((i) => i.id === itemId))
            }
            emptyTitle="Nothing tagged yet"
            emptyText="Add an expense or income here, or pick this trip whenever you add one."
          />
        </Card>
      </div>

      <Modal
        isOpen={dialog === 'edit'}
        onClose={() => setDialog(null)}
        icon={IconTrip}
        title={`Edit ${group.kind}`}
      >
        {dialog === 'edit' && (
          <GroupForm
            initial={group}
            onSubmit={async (values) => {
              if (await update(group.id, values)) {
                setDialog(null)
                refresh()
              }
            }}
          />
        )}
      </Modal>

      <Modal
        isOpen={dialog === 'delete'}
        onClose={() => setDialog(null)}
        icon={IconDelete}
        title={`Delete ${group.kind}`}
      >
        <DeleteAlert
          message={`Delete "${group.name}"? Its ${group.count} ${group.count === 1 ? 'entry stays' : 'entries stay'} in your income and expenses, just no longer tagged.`}
          onCancel={() => setDialog(null)}
          onDelete={async () => {
            if (await remove(group.id)) navigate('/groups', { replace: true })
          }}
        />
      </Modal>

      <Modal
        isOpen={deleting !== null}
        onClose={() => setDeleting(null)}
        icon={IconDelete}
        title="Delete transaction"
      >
        <DeleteAlert
          message={`Delete "${deleting?.title}"? This can't be undone.`}
          onCancel={() => setDeleting(null)}
          onDelete={deleteTransaction}
        />
      </Modal>

      <QuickAddDialog
        type={editing ? kindOf(editing) : null}
        initialData={editing}
        onClose={() => setEditing(null)}
        onAddExpense={saveTransaction}
        onAddIncome={saveTransaction}
      />
    </div>
  )
}

// Keyed by id so moving between groups never shows the previous one.
const GroupDetail = () => {
  const { id } = useParams()
  return <GroupView key={id} id={id} />
}

export default GroupDetail
