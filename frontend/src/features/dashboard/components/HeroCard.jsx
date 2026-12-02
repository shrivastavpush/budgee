import { IconTrendingDown, IconTrendingUp } from '@/shared/utils/icons'
import { Card } from '@/shared/ui/primitives/card'
import Money from '@/shared/ui/Money'

const Pill = ({ icon: Icon, label, children }) => (
  <div className="rounded-2xl bg-[color-mix(in_srgb,var(--on-accent)_14%,transparent)] px-4 py-3">
    <p className="flex items-center gap-1.5 text-xs font-medium opacity-80">
      <Icon aria-hidden="true" /> {label}
    </p>
    <p className="mt-1 text-lg font-semibold sm:text-xl">{children}</p>
  </div>
)

// The first thing on the dashboard: balance, the last 30 days at a glance and what is
// safe to spend today. Solid accent colour, so the page has one clear focal point.
const HeroCard = ({ balance, income30, expense30, safe, hidden, hint }) => (
  <Card
    data-card
    className="relative overflow-hidden border-0 bg-[linear-gradient(135deg,var(--accent),var(--accent-strong))] p-6 text-primary-foreground shadow-accent sm:p-8"
  >
    <div
      aria-hidden="true"
      className="pointer-events-none absolute -top-24 -right-16 size-72 rounded-full bg-[radial-gradient(circle,color-mix(in_srgb,var(--on-accent)_22%,transparent),transparent_65%)]"
    />
    {/* Phones: stacked. Large screens: balance on the left, 30-day figures on the right. */}
    <div className="relative lg:grid lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-center lg:gap-12">
      <div>
        <p className="text-sm font-medium opacity-80">Total balance</p>
        <p className="mt-1 text-4xl font-semibold tracking-tight sm:text-5xl lg:text-6xl">
          <Money value={balance} rollId="dashboard-balance" />
        </p>
        <p className="mt-2 text-sm opacity-80">{hint}</p>
      </div>

      <div className="mt-6 lg:mt-0">
        <div className="grid grid-cols-2 gap-3">
          <Pill icon={IconTrendingUp} label="Income · 30 days">
            <Money value={income30} plain />
          </Pill>
          <Pill icon={IconTrendingDown} label="Spent · 30 days">
            <Money value={expense30} plain />
          </Pill>
        </div>

        {safe && !hidden && (
          <div className="mt-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-t border-[color-mix(in_srgb,var(--on-accent)_22%,transparent)] pt-4">
            <p className="text-sm opacity-80">Safe to spend today</p>
            <p className="text-xl font-semibold">
              <Money value={safe.perDay} plain />
              <span className="ml-2 text-xs font-normal opacity-75">
                {safe.over ? 'budgets used up' : `${safe.daysLeft} days left`}
              </span>
            </p>
          </div>
        )}
      </div>
    </div>
  </Card>
)

export default HeroCard
