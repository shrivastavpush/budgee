import { useState } from 'react'
import { SectionLink } from '@/shared/ui/NavLinks'
import { Badge } from '@/shared/ui/primitives/badge'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/ui/primitives/card'
import SegmentedControl from '@/shared/ui/SegmentedControl'
import Money from '@/shared/ui/Money'
import { MASKED_SHARE } from '@/shared/privacy/PrivacyMask'
import TrendArea from '@/shared/charts/TrendArea'
import ChartEmpty from '@/shared/charts/ChartEmpty'
import { CHART_HEIGHT } from '@/shared/charts/chartConfig'
import Donut from '@/shared/charts/Donut'
import { categoryColor } from '@/shared/charts/categoryColor'
import { useCategoryState } from '@/shared/store'
import { categoryTint } from '@/shared/utils/categoryStyle'

const VIEWS = [
  { value: 'daily', label: 'Daily' },
  { value: 'categories', label: 'Categories' },
]

// One card for "where did it go": daily bars or the category split, one tap apart.
const SpendingCard = ({ trend, categories, total, weekDelta, hidden }) => {
  const [view, setView] = useState('daily')
  const [active, setActive] = useState(null)

  // Top categories, with the rest folded into "Other" so the ring adds up to the total.
  // A colour the user chose for the category wins over the automatic one.
  const { byType } = useCategoryState()
  // A repeated colour (two categories given the same one) falls back to the palette.
  const used = new Set()
  const shown = categories.map((c) => {
    const tint = categoryTint(
      byType.get(`expense|${c.name.toLowerCase()}`)?.color
    )
    const color = tint && !used.has(tint) ? tint : undefined
    if (color) used.add(color)
    return { ...c, color }
  })
  const rest = total - shown.reduce((t, c) => t + c.amount, 0)
  if (rest > total * 0.005)
    shown.push({
      name: 'Other',
      amount: rest,
      pct: (rest / total) * 100,
      other: true,
    })

  return (
    <Card data-card>
      <CardHeader>
        <div>
          <CardTitle>Spending</CardTitle>
          <CardDescription className="flex min-h-5 flex-wrap items-center gap-2">
            Last 30 days
            {weekDelta !== null && (
              <Badge
                variant={
                  hidden ? 'default' : weekDelta > 0 ? 'expense' : 'income'
                }
              >
                {hidden
                  ? `${MASKED_SHARE} this week`
                  : `${weekDelta > 0 ? '↑' : '↓'} ${Math.abs(weekDelta)}% this week`}
              </Badge>
            )}
          </CardDescription>
        </div>
        <SectionLink
          to="/transactions?type=expense"
          className="hidden sm:inline-flex"
        >
          All expenses
        </SectionLink>
      </CardHeader>

      <CardContent>
        <SegmentedControl
          label="Spending view"
          options={VIEWS}
          value={view}
          onChange={setView}
          className="mb-5"
        />

        {view === 'daily' ? (
          <TrendArea data={trend} color="var(--expense-color)" />
        ) : shown.length === 0 ? (
          <ChartEmpty hint="Spending shows up here as you add expenses.">
            No spending in the last 30 days
          </ChartEmpty>
        ) : (
          <div
            className="flex flex-col items-center justify-center gap-6 sm:flex-row sm:gap-8"
            style={{ minHeight: CHART_HEIGHT }}
          >
            <Donut data={shown} activeIndex={active} onActive={setActive}>
              <span className="text-xs text-muted-foreground">Spent</span>
              <span className="font-display text-lg font-bold">
                <Money value={total} plain />
              </span>
            </Donut>
            <ul className="w-full min-w-0 max-w-lg flex-1 space-y-1">
              {shown.map((c, i) => (
                <li
                  key={c.name}
                  onPointerEnter={() => setActive(i)}
                  onPointerLeave={() => setActive(null)}
                  className="flex items-center gap-3 rounded-control px-2 py-2 text-sm hover:bg-muted"
                >
                  <span
                    aria-hidden="true"
                    className="size-3 shrink-0 rounded-full"
                    style={{ background: c.color ?? categoryColor(i, c.other) }}
                  />
                  <span className="min-w-0 flex-1 truncate">{c.name}</span>
                  <span className="text-xs text-muted-foreground">
                    {hidden ? MASKED_SHARE : `${Math.round(c.pct)}%`}
                  </span>
                  <span className="w-24 text-right font-medium">
                    <Money value={c.amount} plain />
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export default SpendingCard
