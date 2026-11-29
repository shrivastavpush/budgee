import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { usePrivacy } from '@/shared/privacy/usePrivacy'
import Private from '@/shared/privacy/Private'
import Money from '@/shared/ui/Money'

const ChartTooltip = ({ active, payload }) => {
  if (!active || !payload?.length) return null
  const { label, amount } = payload[0].payload
  return (
    <div className="rounded-lg border border-border bg-card px-3 py-2 text-xs shadow-md">
      <p className="text-muted-foreground">{label}</p>
      <p className="mt-0.5 text-sm font-semibold text-foreground">
        <Money value={amount} plain />
      </p>
    </div>
  )
}

const reduceMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

// data: [{ label, amount }]
const TrendBars = ({ data = [], color = 'var(--accent)', height = 260 }) => {
  const { moneyCompact } = usePrivacy()
  if (!data.length) {
    return (
      <div
        className="flex items-center justify-center text-sm text-muted-foreground"
        style={{ height }}
      >
        No data to chart yet
      </div>
    )
  }

  return (
    <Private>
      <ResponsiveContainer width="100%" height={height}>
        <BarChart
          data={data}
          margin={{ top: 8, right: 4, left: -8, bottom: 0 }}
        >
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 11, fill: 'var(--text-subtle)' }}
            interval="preserveStartEnd"
            minTickGap={24}
          />
          <YAxis
            tickFormatter={moneyCompact}
            tickLine={false}
            axisLine={false}
            width={56}
            tick={{ fontSize: 11, fill: 'var(--text-subtle)' }}
          />
          <Tooltip
            content={<ChartTooltip />}
            cursor={{ fill: 'var(--surface-muted)' }}
          />
          <Bar
            dataKey="amount"
            fill={color}
            radius={[5, 5, 0, 0]}
            maxBarSize={28}
            isAnimationActive={!reduceMotion()}
          />
        </BarChart>
      </ResponsiveContainer>
    </Private>
  )
}

export default TrendBars
