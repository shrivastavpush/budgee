import { IconTrendingDown, IconTrendingUp } from '@/shared/utils/icons'
import { Card } from '@/shared/ui/primitives/card'
import Reveal from '@/shared/privacy/Reveal'
import Money from '@/shared/ui/Money'

const Pill = ({ icon: Icon, label, children, tone }) => (
  <div className="rounded-2xl bg-[var(--dashboard-hero-panel)] px-4 py-3">
    <p className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
      <Icon aria-hidden="true" /> {label}
    </p>
    <p className={`mt-1 text-lg font-semibold sm:text-xl ${tone}`}>
      {children}
    </p>
  </div>
)

// The first thing on the dashboard: this month's spending and budget room.
const HeroCard = ({ period, expense, income, net, budgetRoom, hidden }) => (
  <Card
    data-card
    className="relative overflow-hidden border-0 [background:var(--dashboard-hero-bg)] p-6 text-[var(--dashboard-hero-fg)] [box-shadow:var(--dashboard-hero-shadow)] sm:p-8"
  >
    <div
      aria-hidden="true"
      className="pointer-events-none absolute -top-24 -right-16 size-72 rounded-full [background:var(--dashboard-hero-orb)]"
    />
    {/* Phones: stacked. Wider layouts: spending on the left, context on the right. */}
    <div className="relative tablet-wide:grid tablet-wide:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] tablet-wide:items-center tablet-wide:gap-12">
      <div>
        <p className="text-sm font-medium opacity-80">Spent this month</p>
        <p className="mt-1 text-4xl font-semibold tracking-tight text-[var(--dashboard-hero-highlight)] sm:text-5xl lg:text-6xl">
          <Money value={expense} rollId="dashboard-expense" />
        </p>
        <p className="mt-2 text-sm opacity-80">{period}</p>
      </div>

      <div className="mt-6 tablet-wide:mt-0">
        <div className="grid grid-cols-2 gap-3">
          <Pill
            icon={IconTrendingUp}
            label="Income"
            tone="text-[var(--income-color)]"
          >
            <Money value={income} plain />
          </Pill>
          <Pill
            icon={net >= 0 ? IconTrendingUp : IconTrendingDown}
            label="Net"
            tone={
              net >= 0
                ? 'text-[var(--income-color)]'
                : 'text-[var(--expense-color)]'
            }
          >
            <Money value={net} plain />
          </Pill>
        </div>

        {budgetRoom && (
          <Reveal show={!hidden}>
            <div className="mt-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-t border-[var(--dashboard-hero-divider)] pt-4">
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
                className="h-1.5 w-full basis-full overflow-hidden rounded-full bg-[var(--dashboard-hero-track)]"
              >
                <div
                  className={`h-full rounded-full transition-[width] duration-500 ${
                    budgetRoom.over
                      ? 'bg-[var(--expense-color)]'
                      : 'bg-[var(--dashboard-hero-fill)]'
                  }`}
                  style={{ width: `${Math.round(budgetRoom.used * 100)}%` }}
                />
              </div>
              <p
                className={`basis-full text-sm ${
                  budgetRoom.over
                    ? 'font-medium text-[var(--expense-color)]'
                    : 'text-muted-foreground'
                }`}
              >
                <Money value={Math.abs(budgetRoom.left)} plain />{' '}
                {budgetRoom.over ? 'over budget' : 'remaining'} across your set
                category budgets this month
              </p>
              <p className="basis-full text-xs text-muted-foreground">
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
