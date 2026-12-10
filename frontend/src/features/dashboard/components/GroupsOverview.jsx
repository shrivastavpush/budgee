import { Link } from 'react-router-dom'
import { IconArrowRight, IconPlus, IconTrip } from '@/shared/utils/icons'
import { Button } from '@/shared/ui/primitives/button'
import { Card } from '@/shared/ui/primitives/card'
import GroupCard from '@/features/groups/components/GroupCard'

// Up to three recent trips or groups with what each cost; a prompt when there are none.
const GroupsOverview = ({ groups }) => (
  <section aria-labelledby="groups-title">
    <div className="mb-3 flex items-center justify-between gap-2">
      <h2 id="groups-title" className="type-title-lg">
        Trips &amp; groups
      </h2>
      <Button asChild variant="ghost" size="sm">
        <Link to="/groups">
          {groups.length ? 'View all' : 'Create one'}{' '}
          <IconArrowRight aria-hidden="true" />
        </Link>
      </Button>
    </div>

    {groups.length ? (
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
        {groups.map((group) => (
          <li key={group.id}>
            <GroupCard group={group} className="h-full" />
          </li>
        ))}
      </ul>
    ) : (
      <Card data-card>
        <Link
          to="/groups"
          className="flex items-center gap-4 rounded-[inherit] p-5 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
        >
          <span
            aria-hidden="true"
            className="flex size-12 shrink-0 items-center justify-center rounded-card bg-accent-soft text-2xl text-primary"
          >
            <IconTrip />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold">
              Planning a trip or sharing a flat?
            </span>
            <span className="block text-xs text-muted-foreground">
              Group its income and expenses to see what the whole thing cost.
            </span>
          </span>
          <IconPlus aria-hidden="true" className="shrink-0 text-primary" />
        </Link>
      </Card>
    )}
  </section>
)

export default GroupsOverview
