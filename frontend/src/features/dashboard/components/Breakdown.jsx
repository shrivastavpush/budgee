import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/ui/primitives/card'
import { usePrivacy } from '@/shared/privacy/usePrivacy'
import Private from '@/shared/privacy/Private'
import EmptyState from '@/shared/ui/EmptyState'

// Ranked list with proportional bars (e.g. top spending categories).
const Breakdown = ({ title, description, items, barClass = 'bg-primary' }) => {
  const { money } = usePrivacy()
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
          <EmptyState title="No data yet" />
        ) : (
          <ul className="space-y-4">
            {items.map((item) => (
              <li key={item.name}>
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="flex min-w-0 items-center gap-2">
                    {item.icon && (
                      <img src={item.icon} alt="" className="size-4 shrink-0" />
                    )}
                    <span className="truncate font-medium">{item.name}</span>
                  </span>
                  <span className="shrink-0 tabular-nums text-muted-foreground">
                    {money(item.amount)}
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
