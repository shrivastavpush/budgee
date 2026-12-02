import { CHART_HEIGHT } from './chartConfig'

// The one "nothing to plot" message, sized like the chart it stands in for.
const ChartEmpty = ({ children, height = CHART_HEIGHT }) => (
  <div
    className="flex items-center justify-center text-center text-sm text-muted-foreground"
    style={{ height }}
  >
    {children}
  </div>
)

export default ChartEmpty
