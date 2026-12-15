import { IconTrendingUp } from '@/shared/utils/icons'
import { CHART_HEIGHT } from './chartConfig'

// The one "nothing to plot" view, sized like the chart it stands in for and styled like
// the privacy placeholder, so a chart is always a rounded panel at the same height.
const ChartEmpty = ({ children, hint, height = CHART_HEIGHT }) => (
  <div
    className="flex flex-col items-center justify-center gap-1 rounded-control border-[1.5px] border-dashed border-outline-variant px-6 text-center"
    style={{ height }}
  >
    <IconTrendingUp aria-hidden="true" className="mb-1 text-2xl text-subtle" />
    <p className="text-sm font-semibold">{children}</p>
    {hint && <p className="max-w-xs text-xs text-muted-foreground">{hint}</p>}
  </div>
)

export default ChartEmpty
