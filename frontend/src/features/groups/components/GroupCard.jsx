import { Link } from 'react-router-dom'
import { Card } from '@/shared/ui/primitives/card'
import Money from '@/shared/ui/Money'
import { cn } from '@/shared/lib/utils'
import { groupSubtitle } from '../utils'
import GroupIcon from './GroupIcon'

// One trip or group at a glance: what it cost, what came back, how many entries.
// The whole card is the link, so it works as a big touch target.
const GroupCard = ({ group, className }) => (
  <Card
    data-card
    className={cn(
      'transition-shadow hover:shadow-float focus-within:ring-[3px] focus-within:ring-ring/40',
      className
    )}
  >
    <Link
      to={`/groups/${group.id}`}
      className="block rounded-[inherit] p-4 outline-none sm:p-5"
    >
      <div className="flex items-center gap-3">
        <GroupIcon group={group} />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{group.name}</p>
          <p className="truncate text-xs text-muted-foreground">
            {groupSubtitle(group)}
          </p>
        </div>
      </div>

      <p className="mt-4 text-xs text-muted-foreground">Spent</p>
      <p className="text-2xl font-semibold tracking-tight">
        <Money value={group.expense} plain />
      </p>

      <div className="mt-3 flex items-baseline justify-between gap-2 border-t border-border pt-3 text-xs text-muted-foreground">
        <span>
          {group.count} {group.count === 1 ? 'entry' : 'entries'}
        </span>
        {group.income > 0 && (
          <span className="font-medium text-[var(--income-color)]">
            +<Money value={group.income} plain /> back
          </span>
        )}
      </div>
    </Link>
  </Card>
)

export default GroupCard
