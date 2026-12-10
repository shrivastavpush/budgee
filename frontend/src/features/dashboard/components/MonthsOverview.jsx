import { SummaryCard } from '@/shared/ui/Summary'
import { IconCalendar } from '@/shared/utils/icons'
import { monthLabel } from '../utils'

const MonthIcon = () => (
  <span
    aria-hidden="true"
    className="flex size-10 shrink-0 items-center justify-center rounded-control bg-accent-soft text-primary"
  >
    <IconCalendar />
  </span>
)

const MonthCard = ({ month, current, onOpen }) => (
  <SummaryCard
    onClick={() => onOpen(month.month)}
    label={`${monthLabel(month.month)}: open details`}
    icon={<MonthIcon />}
    title={monthLabel(month.month)}
    badge={current ? 'Now' : null}
    income={month.income}
    expense={month.expense}
    net={month.net}
    count={month.count}
  />
)

// The last three months side by side; tap one for everything in it.
const MonthsOverview = ({ months, onOpen }) => (
  <section aria-labelledby="months-title">
    <h2 id="months-title" className="type-title-lg mb-3">
      Last 3 months
    </h2>
    <ul className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
      {months.map((month, i) => (
        <li key={month.month}>
          <MonthCard month={month} current={i === 0} onOpen={onOpen} />
        </li>
      ))}
    </ul>
  </section>
)

export default MonthsOverview
