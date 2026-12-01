import { LuTrendingDown, LuTrendingUp } from '@/shared/utils/icons'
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
    className="relative overflow-hidden border-0 bg-[linear-gradient(135deg,var(--accent),var(--accent-strong))] p-6 text-primary-foreground shadow-[0_20px_40px_-16px_color-mix(in_srgb,var(--accent)_60%,transparent)] sm:p-8"
  >
    <div
      aria-hidden="true"
      className="pointer-events-none absolute -top-24 -right-16 size-72 rounded-full bg-[radial-gradient(circle,color-mix(in_srgb,var(--on-accent)_22%,transparent),transparent_65%)]"
    />
    <div className="relative">
      <p className="text-sm font-medium opacity-80">Total balance</p>
      <p className="mt-1 text-4xl font-semibold tracking-tight sm:text-5xl">
        <Money value={balance} />
      </p>
      <p className="mt-2 text-sm opacity-80">{hint}</p>

      <div className="mt-6 grid grid-cols-2 gap-3">
        <Pill icon={LuTrendingUp} label="Income · 30 days">
          <Money value={income30} plain />
        </Pill>
        <Pill icon={LuTrendingDown} label="Spent · 30 days">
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
  </Card>
)

export default HeroCard
