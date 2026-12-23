import { useMemo, useState } from 'react'
import { usePrivacy } from '@/shared/privacy/usePrivacy'
import { prepareOverviewData } from '@/shared/utils/helper'
import { useDashboard } from '@/features/dashboard/hooks/useDashboard'
import SpendingCard from '@/features/dashboard/components/SpendingCard'
import MonthsOverview from '@/features/dashboard/components/MonthsOverview'
import MonthDialog from '@/features/dashboard/components/MonthDialog'
import { CardSkeleton } from '@/shared/ui/skeletons'
import Reveal from '@/shared/ui/Reveal'

// Where the money went (last 30 days) and the last three months, above the list.
const OverviewSection = () => {
  const { dashboardData: data } = useDashboard()
  const { hidden } = usePrivacy()
  const [month, setMonth] = useState({ key: null, open: false })
  const months = data?.months ?? []

  const spending = useMemo(() => {
    const block = data?.last30DaysExpenses
    if (!block?.total) return null
    const trend = prepareOverviewData(
      (block.daily ?? []).map((d) => ({ date: d.date, amount: d.amount }))
    ).map(({ month, amount }) => ({
      label: month.replace(/-\d{4}$/, '').replace('-', ' '),
      amount,
    }))
    const week = trend.slice(-7).reduce((t, d) => t + d.amount, 0)
    const before = trend.slice(-14, -7).reduce((t, d) => t + d.amount, 0)
    const categories = (block.breakdown ?? [])
      .slice(0, 5)
      .map((b) => ({ ...b, pct: (b.amount / block.total) * 100 }))
    return {
      trend,
      categories,
      total: block.total,
      weekDelta:
        before > 0 ? Math.round(((week - before) / before) * 100) : null,
    }
  }, [data])

  if (data && !spending && months.length === 0) return null
  return (
    <Reveal
      ready={Boolean(data)}
      skeleton={<CardSkeleton className="h-[430px]" />}
      className="space-y-6 lg:space-y-8"
    >
      {spending && <SpendingCard {...spending} hidden={hidden} />}
      {months.length > 0 && (
        <MonthsOverview
          months={months}
          onOpen={(key) => setMonth({ key, open: true })}
        />
      )}
      <MonthDialog
        month={month.key}
        open={month.open}
        onClose={() => setMonth((m) => ({ ...m, open: false }))}
      />
    </Reveal>
  )
}

export default OverviewSection
