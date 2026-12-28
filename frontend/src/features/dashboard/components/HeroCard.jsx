import { IconTrendingDown, IconTrendingUp } from '@/shared/utils/icons'
import { Card } from '@/shared/ui/primitives/card'
import { MaskedFill } from '@/shared/privacy/PrivacyMask'
import Money from '@/shared/ui/Money'
import Sparkline from '@/shared/charts/Sparkline'

const Pill = ({ icon: Icon, label, children, tone, series, spark }) => (
  <div className="relative overflow-hidden rounded-tile bg-[var(--dashboard-hero-panel)] px-4 py-3.5 backdrop-blur-sm">
    <p className="flex items-center gap-1.5 text-sm font-medium opacity-70">
      <Icon aria-hidden="true" /> {label}
    </p>
    {series && (
      <Sparkline
        values={series}
        color={spark}
        className="pointer-events-none absolute inset-x-0 bottom-0 h-8 w-full opacity-70"
      />
    )}
    <p
      className={`relative mt-1 font-display text-xl font-bold tracking-tight sm:text-2xl ${tone}`}
    >
      {children}
    </p>
  </div>
)

// The first thing on the dashboard: this month's spending and budget room.
const HeroCard = ({
  period,
  expense,
  income,
  net,
  budgetRoom,
  hidden,
  incomeSeries,
  netSeries,
}) => (
  <Card
    data-card
    className="relative overflow-hidden border-0 [background:var(--dashboard-hero-bg)] p-7 text-[var(--dashboard-hero-fg)] [box-shadow:var(--dashboard-hero-shadow)] sm:p-10"
  >
    <div aria-hidden="true" className="hero-mesh" />
    <div aria-hidden="true" className="hero-grain" />
    {/* Phones: stacked. Wider layouts: spending on the left, context on the right. */}
    <div className="relative tablet-wide:grid tablet-wide:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] tablet-wide:items-center tablet-wide:gap-12">
      <div>
        <p className="text-sm font-semibold tracking-wide uppercase opacity-70">
          {budgetRoom ? 'Safe to spend today' : 'Spent this month'}
        </p>
        <p className="mt-3 text-5xl font-bold tracking-[-0.045em] text-[var(--dashboard-hero-highlight)] sm:text-6xl lg:text-7xl">
          {budgetRoom ? (
            <Money value={budgetRoom.perDay} rollId="dashboard-per-day" />
          ) : (
            <Money value={expense} rollId="dashboard-expense" />
          )}
        </p>
        <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm font-medium">
          <span className="rounded-full bg-[var(--dashboard-hero-panel)] px-3 py-1">
            {period}
          </span>
          {budgetRoom && (
            <span className="opacity-80">
              Spent <Money value={expense} plain />
            </span>
          )}
        </p>
      </div>

      <div className="mt-6 tablet-wide:mt-0">
        <div className="grid grid-cols-2 gap-3">
          <Pill
            icon={IconTrendingUp}
            label="Income"
            series={hidden ? null : incomeSeries}
            spark="var(--hero-gain)"
            tone="text-[var(--hero-gain)]"
          >
            <Money value={income} plain />
          </Pill>
          <Pill
            icon={hidden || net >= 0 ? IconTrendingUp : IconTrendingDown}
            label="Net"
            series={hidden ? null : netSeries}
            spark={net >= 0 ? 'var(--hero-gain)' : 'var(--hero-loss)'}
            tone={
              net >= 0 ? 'text-[var(--hero-gain)]' : 'text-[var(--hero-loss)]'
            }
          >
            <Money value={net} plain />
          </Pill>
        </div>

        {budgetRoom && (
          <>
            <div className="mt-4 flex flex-wrap gap-y-2 border-t border-[var(--dashboard-hero-divider)] pt-4">
              <div
                role="progressbar"
                aria-label="Budget used this month"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={
                  hidden ? undefined : Math.round(budgetRoom.used * 100)
                }
                aria-valuetext={
                  hidden
                    ? 'Hidden'
                    : `${Math.round(budgetRoom.used * 100)} percent`
                }
                className="h-2.5 w-full basis-full overflow-hidden rounded-full bg-[var(--dashboard-hero-track)]"
              >
                {hidden ? (
                  <MaskedFill />
                ) : (
                  <div
                    className={`h-full rounded-full transition-[width] duration-500 ${
                      budgetRoom.over
                        ? 'bg-[var(--hero-loss)]'
                        : 'bg-[var(--dashboard-hero-fill)]'
                    }`}
                    style={{ width: `${Math.round(budgetRoom.used * 100)}%` }}
                  />
                )}
              </div>
              <p
                className={`basis-full text-sm ${
                  hidden
                    ? 'opacity-75'
                    : budgetRoom.over
                      ? 'font-medium text-[var(--hero-loss)]'
                      : 'opacity-75'
                }`}
              >
                <Money value={Math.abs(budgetRoom.left)} plain />{' '}
                {hidden
                  ? 'left or over'
                  : budgetRoom.over
                    ? 'over budget'
                    : 'left'}{' '}
                · {budgetRoom.daysLeft} days to go
              </p>
              <p className="basis-full text-xs opacity-60">
                From your category budgets; upcoming bills not included.
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  </Card>
)

export default HeroCard
