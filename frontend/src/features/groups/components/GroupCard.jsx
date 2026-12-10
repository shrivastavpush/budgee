import { SummaryCard } from '@/shared/ui/Summary'
import { groupSubtitle } from '../utils'
import GroupIcon from './GroupIcon'

// One trip or group at a glance, in the same shape as a month card.
const GroupCard = ({ group, className }) => (
  <SummaryCard
    to={`/groups/${group.id}`}
    icon={<GroupIcon group={group} />}
    title={group.name}
    subtitle={groupSubtitle(group)}
    income={group.income}
    expense={group.expense}
    net={group.net}
    count={group.count}
    className={className}
  />
)

export default GroupCard
