import { IconTrendingDown, IconTrendingUp } from '@/shared/utils/icons'
import { Card } from '@/shared/ui/primitives/card'
import Reveal from '@/shared/privacy/Reveal'
import Money from '@/shared/ui/Money'

const Pill = ({ icon: Icon, label, children }) => (
  <div className="rounded-2xl bg-[color-mix(in_srgb,var(--on-accent)_14%,transparent)] px-4 py-3">
    <p className="flex items-center gap-1.5 text-xs font-medium opacity-80">
      <Icon aria-hidden="true" /> {label}
    </p>
    <p className="mt-1 text-lg font-semibold sm:text-xl">{children}</p>
  </div>
)

// The first thing on the dashboard: all-time totals and current budget room.
const HeroCard = ({ expense, income, balance, budgetRoom, hidden, hint }) => (
  <Card
    data-card
    className="relative overflow-hidden border-0 bg-[linear-gradient(135deg,var(--accent),var(--accent-strong))] p-6 text-primary-foreground shadow-accent sm:p-8"
  >
    <div
      aria-hidden="true"
      className="pointer-events-none absolute -top-24 -right-16 size-72 rounded-full bg-[radial-gradient(circle,color-mix(in_srgb,var(--on-accent)_22%,transparent),transparent_65%)]"
    />
    {/* Phones: stacked. Large screens: total on the left, the rest on the right. */}
    <div className="relative lg:grid lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-center lg:gap-12">
      <div>
        <p className="text-sm font-medium opacity-80">All-time expenses</p>
        <p className="mt-1 text-4xl font-semibold tracking-tight sm:text-5xl lg:text-6xl">
          <Money value={expense} rollId="dashboard-expense" />
        </p>
        <p className="mt-2 text-sm opacity-80">{hint}</p>
      </div>

      <div className="mt-6 lg:mt-0">
        <div className="grid grid-cols-2 gap-3">
          <Pill icon={IconTrendingUp} label="All-time income">
            <Money value={income} plain />
          </Pill>
          <Pill icon={IconTrendingDown} label="All-time net balance">
            <Money value={balance} plain />
          </Pill>
        </div>

        {budgetRoom && (
          <Reveal show={!hidden}>
            <div className="mt-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-t border-[color-mix(in_srgb,var(--on-accent)_22%,transparent)] pt-4">
              <p className="text-sm opacity-80">Daily budget pace</p>
              <p className="text-xl font-semibold">
                <Money value={budgetRoom.perDay} plain />
                <span className="ml-2 text-xs font-normal opacity-75">
                  per day · {budgetRoom.daysLeft} days left
                </span>
              </p>
              <div
                role="progressbar"
                aria-label="Budget used this month"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(budgetRoom.used * 100)}
                className="h-1.5 w-full basis-full overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--on-accent)_22%,transparent)]"
              >
                <div
                  className="h-full rounded-full bg-[var(--on-accent)] transition-[width] duration-500"
                  style={{ width: `${Math.round(budgetRoom.used * 100)}%` }}
                />
              </div>
              <p className="basis-full text-xs opacity-75">
                <Money value={Math.abs(budgetRoom.left)} plain />{' '}
                {budgetRoom.over ? 'over budget' : 'remaining'} across your set
                category budgets this month
              </p>
              <p className="basis-full text-xs opacity-70">
                Estimate only; excludes unbudgeted spending and upcoming bills.
              </p>
            </div>
          </Reveal>
        )}
      </div>
    </div>
  </Card>
)

export default HeroCard
