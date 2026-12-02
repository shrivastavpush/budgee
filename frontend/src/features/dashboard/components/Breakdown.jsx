import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/ui/primitives/card'
import { IconListOrdered } from '@/shared/utils/icons'
import Money from '@/shared/ui/Money'
import Private from '@/shared/privacy/Private'
import EmptyState from '@/shared/ui/EmptyState'
import ItemIcon from '@/shared/ui/ItemIcon'

// Ranked list with proportional bars (e.g. top spending categories).
const Breakdown = ({ title, description, items, barClass = 'bg-primary' }) => {
  return (
    <Card data-card>
      <CardHeader>
        <div>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </div>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <EmptyState icon={IconListOrdered} title="No data yet" />
        ) : (
          <ul className="space-y-4">
            {items.map((item) => (
              <li key={item.name}>
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="flex min-w-0 items-center gap-2">
                    <ItemIcon name={item.name} icon={item.icon} size="sm" />
                    <span className="truncate font-medium">{item.name}</span>
                  </span>
                  <span className="shrink-0 text-muted-foreground">
                    <Money value={item.amount} plain />
                  </span>
                </div>
                <Private className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
                  <div
                    className={`h-full rounded-full ${barClass}`}
                    style={{ width: `${Math.max(item.pct, 2)}%` }}
                  />
                </Private>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}

export default Breakdown
