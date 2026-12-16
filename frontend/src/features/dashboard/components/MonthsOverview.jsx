import { SummaryCard } from '@/shared/ui/Summary'
import { monthLabel } from '../utils'
import { CARD_GRID } from '@/shared/ui/layoutStyle'

// The last three months side by side, shaped like the trip and group cards; tap one
// for everything in it.
const MonthsOverview = ({ months, onOpen }) => (
  <section aria-labelledby="months-title">
    <h2 id="months-title" className="type-title-lg mb-3">
      Last 3 months
    </h2>
    <ul className={CARD_GRID}>
      {months.map((month, i) => (
        <li key={month.month}>
          <SummaryCard
            title={monthLabel(month.month)}
            badge={i === 0 ? 'Now' : undefined}
            income={month.income}
            expense={month.expense}
            net={month.net}
            count={month.count}
            label={`${monthLabel(month.month)}: open details`}
            onClick={() => onOpen(month.month)}
            className="h-full"
          />
        </li>
      ))}
    </ul>
  </section>
)

export default MonthsOverview
