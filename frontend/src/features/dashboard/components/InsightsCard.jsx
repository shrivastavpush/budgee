import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/shared/ui/primitives/card'
import { formatINRWhole } from '@/shared/utils/helper'
import { formatDate } from '@/shared/utils/dateFormat.js'

// Plain-language "what stands out" lines (see monthInsights). Amounts are written out,
// so the card is not shown while amounts are hidden.
const InsightsCard = ({ insights }) => {
  const { forecast, unusual, top } = insights
  const lines = []
  if (forecast) {
    const { projected, vsLast } = forecast
    lines.push([
      '📈',
      `At this pace you'll spend about ${formatINRWhole(projected)} this month` +
        (vsLast === null
          ? '.'
          : vsLast === 0
            ? ', the same as last month.'
            : `, ${Math.abs(vsLast)}% ${vsLast > 0 ? 'more' : 'less'} than last month.`),
    ])
  }
  if (unusual) {
    lines.push([
      '⚡',
      `${formatDate(unusual.date)} was a big day: ${formatINRWhole(unusual.amount)}, against a usual ${formatINRWhole(unusual.typical)}.`,
    ])
  }
  if (top) {
    lines.push([
      '🍽️',
      `${top.name} is ${top.pct}% of your spending in the last 30 days.`,
    ])
  }
  return (
    <Card data-card>
      <CardHeader>
        <CardTitle className="type-title-lg">What stands out</CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="space-y-3">
          {lines.map(([icon, text]) => (
            <li key={text} className="flex gap-3 text-sm">
              <span aria-hidden="true">{icon}</span>
              <span>{text}</span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}

export default InsightsCard
