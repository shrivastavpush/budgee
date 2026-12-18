import { Badge } from '@/shared/ui/primitives/badge'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/ui/primitives/card'
import Money from '@/shared/ui/Money'
import { MASKED_SHARE } from '@/shared/privacy/PrivacyMask'
import { formatDate } from '@/shared/utils/dateFormat.js'
import { pluralize } from '@/shared/utils/plural'

const Stat = ({ label, children }) => (
  <div className="min-w-0">
    <dt className="text-xs text-muted-foreground">{label}</dt>
    <dd className="mt-0.5 truncate text-sm font-semibold">{children}</dd>
  </div>
)

// "Your week": the last 7 days against the 7 before, from numbers the dashboard has.
const WeekRecap = ({ recap, hidden }) => {
  const { spent, earned, net, spentDelta, noSpendDays, top, streak } = recap
  return (
    <Card data-card>
      <CardHeader>
        <div>
          <CardTitle className="type-title-lg">Your week</CardTitle>
          <CardDescription className="flex flex-wrap items-center gap-2">
            Last 7 days
            {spentDelta !== null && (
              <Badge
                variant={
                  hidden ? 'default' : spentDelta > 0 ? 'expense' : 'income'
                }
              >
                {hidden
                  ? `${MASKED_SHARE} vs last week`
                  : `${spentDelta > 0 ? '↑' : '↓'} ${Math.abs(spentDelta)}% spending vs last week`}
              </Badge>
            )}
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-4">
          <Stat label="Spent">
            <Money value={spent} plain />
          </Stat>
          <Stat label="Earned">
            <Money value={earned} plain />
          </Stat>
          <Stat label={net >= 0 ? 'Saved' : 'Overspent'}>
            <Money value={Math.abs(net)} plain />
          </Stat>
          <Stat label="No-spend days">{noSpendDays} of 6</Stat>
        </dl>
        <p className="mt-4 text-xs text-muted-foreground">
          {top && !hidden && (
            <>
              Biggest day: {formatDate(top.date)} ·{' '}
              <Money value={top.amount} plain />.{' '}
            </>
          )}
          {streak > 1
            ? `🔥 ${pluralize(streak, 'day')} in a row logged. Keep it going!`
            : 'Log something today to start a streak.'}
        </p>
      </CardContent>
    </Card>
  )
}

export default WeekRecap
