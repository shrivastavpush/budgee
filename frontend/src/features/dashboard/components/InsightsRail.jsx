import { cn } from '@/shared/lib/utils'

const TONE = {
  bad: 'bg-[var(--expense-soft)] border-transparent',
  good: 'bg-[var(--income-soft)] border-transparent',
  warn: 'bg-card border-border',
  info: 'bg-card border-border',
}

// Short plain-language readouts. Phones: a swipeable rail; larger screens: a row.
const InsightsRail = ({ items, stacked = false }) => (
  <ul
    data-card
    // Scrollable on phones, so keyboard and switch users must be able to focus it.
    tabIndex={0}
    aria-label="Insights"
    className={cn(
      '-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden',
      stacked && 'lg:flex lg:h-full lg:flex-col lg:overflow-visible'
    )}
  >
    {items.map((i) => (
      <li
        key={i.id}
        className={cn(
          'flex min-w-[17rem] snap-start items-start gap-3 rounded-card border px-5 py-4 text-sm sm:min-w-0',
          stacked && 'lg:flex-1 lg:items-center',
          TONE[i.tone] ?? TONE.info
        )}
      >
        <span aria-hidden="true" className="text-xl leading-5">
          {i.emoji}
        </span>
        <span className="text-foreground">{i.text}</span>
      </li>
    ))}
  </ul>
)

export default InsightsRail
