import { useEffect, useState } from 'react'
import { useShell } from '@/app/shell/ShellContext'
import { useFabAction } from '@/app/shell/useFabAction'
import { IconPlus, IconTrip } from '@/shared/utils/icons'
import Modal from '@/shared/ui/Modal'
import PageHeader from '@/shared/ui/PageHeader'
import { CardSkeleton } from '@/shared/ui/skeletons'
import { Button } from '@/shared/ui/primitives/button'
import { useGroups } from '../hooks/useGroups'
import GroupCard from '../components/GroupCard'
import GroupForm from '../components/GroupForm'
import { CARD_GRID, STACK } from '@/shared/ui/layoutStyle'
import DataState from '@/shared/ui/DataState'

const Groups = () => {
  const { refreshKey } = useShell()
  const { items, loading, error, fetchGroups, create } = useGroups()
  const [creating, setCreating] = useState(false)
  useFabAction('New trip or group', () => setCreating(true))

  useEffect(() => {
    fetchGroups()
  }, [fetchGroups, refreshKey])

  const save = async (values) => {
    if (await create(values)) setCreating(false)
  }
  const newButton = (
    <Button
      size="sm"
      className="w-full sm:w-auto"
      onClick={() => setCreating(true)}
    >
      <IconPlus aria-hidden="true" /> New trip or group
    </Button>
  )

  return (
    <div className={STACK}>
      <PageHeader
        title="Trips & groups"
        description="Everything for a trip, a flat or an event, in one place."
        actions={items.length > 0 ? newButton : null}
      />

      <DataState
        loading={loading}
        skeleton={
          <div className={CARD_GRID}>
            {[0, 1, 2].map((i) => (
              <CardSkeleton
                key={i}
                className="h-[195px] sm:h-[203px] lg:h-[219px]"
              />
            ))}
          </div>
        }
        error={error}
        hasData={items.length > 0}
        errorTitle="Couldn't load your trips and groups"
        onRetry={fetchGroups}
        empty={items.length === 0}
        emptyProps={{
          icon: IconTrip,
          title: 'No trips or groups yet',
          text: 'Planning a trip, a flat or an event? Create a group, tag spending to it, and see what the whole thing cost.',
          action: newButton,
        }}
      >
        <ul className={CARD_GRID}>
          {items.map((group) => (
            <li key={group.id}>
              <GroupCard group={group} className="h-full" />
            </li>
          ))}
        </ul>
      </DataState>

      <Modal
        isOpen={creating}
        onClose={() => setCreating(false)}
        icon={IconTrip}
        title="New trip or group"
        description="Tag transactions with it from the add form or its page."
      >
        {creating && <GroupForm onSubmit={save} />}
      </Modal>
    </div>
  )
}

export default Groups
