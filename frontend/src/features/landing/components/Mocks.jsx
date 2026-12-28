import { IconDownload, IconSmartphone } from '@/shared/utils/icons.jsx'

const Surface = ({ children, className = '' }) => (
  <div
    className={`rounded-card bg-[var(--surface)] p-6 shadow-card ${className}`}
  >
    {children}
  </div>
)

export const HeroMock = () => (
  <div
    data-hero-mock
    className="w-full max-w-md overflow-hidden rounded-card [background:var(--dashboard-hero-bg)] p-7 text-[var(--dashboard-hero-fg)] [box-shadow:var(--dashboard-hero-shadow)]"
  >
    <div>
      <div>
        <p className="text-sm font-semibold tracking-wide uppercase opacity-70">
          Safe to spend today
        </p>
        <p className="mt-1 font-display text-5xl font-bold tracking-[-0.04em] text-[var(--dashboard-hero-highlight)] tabular-nums">
          ₹<span data-count>537</span>
        </p>
        <p className="mt-2 text-sm opacity-80">Spent ₹12,400 · 12 days to go</p>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 text-sm">
        <div className="rounded-tile bg-[var(--dashboard-hero-panel)] px-4 py-3">
          <p className="text-xs font-medium opacity-80">Income</p>
          <p className="mt-1 font-display text-lg font-bold text-[var(--hero-gain)] tabular-nums">
            ₹1,20,000
          </p>
        </div>
        <div className="rounded-tile bg-[var(--dashboard-hero-panel)] px-4 py-3">
          <p className="text-xs font-medium opacity-80">Net</p>
          <p className="mt-1 font-display text-lg font-bold text-[var(--hero-gain)] tabular-nums">
            ₹84,250
          </p>
        </div>
      </div>
    </div>
  </div>
)

export const SpendMock = () => (
  <Surface>
    <p className="text-sm font-semibold">New expense</p>
    <p className="mt-4 font-display text-5xl font-bold tracking-[-0.04em] tabular-nums">
      ₹349
    </p>
    <div className="mt-4 flex flex-wrap gap-2">
      {['Groceries', 'Food', 'Travel'].map((label, i) => (
        <span
          key={label}
          className={`rounded-full px-3 py-1.5 text-xs font-medium ${
            i === 0
              ? 'bg-[var(--accent)] text-[var(--on-accent)]'
              : 'bg-[var(--surface-muted)] text-[var(--text-secondary)]'
          }`}
        >
          {label}
        </span>
      ))}
    </div>
    <div className="mt-5 rounded-full bg-[var(--accent)] px-4 py-3 text-center text-sm font-semibold text-[var(--on-accent)]">
      Save ₹349
    </div>
  </Surface>
)

const txns = [
  { name: 'Salary', date: 'Today', amt: '+₹1,20,000', income: true },
  { name: 'Groceries', date: 'Yesterday', amt: '-₹2,450', income: false },
  { name: 'Rent', date: '1 Nov', amt: '-₹18,000', income: false },
  { name: 'Freelance', date: '28 Oct', amt: '+₹12,500', income: true },
]

export const TransactionsMock = () => (
  <Surface>
    <p className="text-sm font-semibold">Recent activity</p>
    <ul className="mt-3 divide-y divide-[var(--border)]">
      {txns.map((t) => (
        <li key={t.name} className="flex items-center justify-between py-3">
          <div>
            <p className="text-sm font-medium">{t.name}</p>
            <p className="text-xs text-[var(--text-subtle)]">{t.date}</p>
          </div>
          <span
            className={`text-sm font-semibold tabular-nums ${
              t.income
                ? 'text-[var(--income-color)]'
                : 'text-[var(--expense-color)]'
            }`}
          >
            {t.amt}
          </span>
        </li>
      ))}
    </ul>
  </Surface>
)

const recurring = [
  { name: 'Rent', when: '1st each month', amt: '₹18,000' },
  { name: 'Netflix', when: '12th each month', amt: '₹649' },
  { name: 'Salary', when: 'Last working day', amt: '+₹1,20,000' },
]

export const RecurringMock = () => (
  <Surface>
    <p className="text-sm font-semibold">Coming up</p>
    <p className="mt-1 text-xs text-[var(--text-subtle)]">
      Recorded automatically on the day
    </p>
    <ul className="mt-3 divide-y divide-[var(--border)]">
      {recurring.map((r) => (
        <li
          key={r.name}
          className="flex items-center justify-between gap-3 py-3"
        >
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{r.name}</p>
            <p className="text-xs text-[var(--text-subtle)]">{r.when}</p>
          </div>
          <span className="shrink-0 text-sm font-semibold tabular-nums">
            {r.amt}
          </span>
        </li>
      ))}
    </ul>
  </Surface>
)

const budgets = [
  { name: 'Groceries', amount: '₹3,200 of ₹5,000', pct: 64 },
  { name: 'Food', amount: '₹4,260 of ₹6,000', pct: 71 },
  { name: 'Travel', amount: '₹2,700 of ₹3,000', pct: 90 },
]

export const BudgetsMock = () => (
  <Surface>
    <p className="text-sm font-semibold">Monthly budgets</p>
    <div className="mt-4 space-y-4">
      {budgets.map((budget) => (
        <div key={budget.name}>
          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="font-medium">{budget.name}</span>
            <span className="text-xs text-[var(--text-secondary)] tabular-nums">
              {budget.amount}
            </span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--surface-muted)]">
            <div
              className={`h-full rounded-full ${
                budget.pct >= 80
                  ? 'bg-[var(--warn-color)]'
                  : 'bg-[var(--accent)]'
              }`}
              style={{ width: `${budget.pct}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  </Surface>
)

export const GroupsMock = () => (
  <Surface>
    <p className="text-sm font-semibold">Goa trip</p>
    <p className="mt-1 text-xs text-[var(--text-subtle)]">
      12 expenses · Dec 2026
    </p>
    <div className="mt-4 grid grid-cols-3 gap-2 text-center text-sm">
      <div className="rounded-tile bg-[var(--surface-muted)] px-2 py-3">
        <p className="text-xs text-[var(--text-subtle)]">Income</p>
        <p className="mt-1 font-display text-sm font-bold text-[var(--income-color)] tabular-nums">
          ₹8,000
        </p>
      </div>
      <div className="rounded-tile bg-[var(--surface-muted)] px-2 py-3">
        <p className="text-xs text-[var(--text-subtle)]">Spent</p>
        <p className="mt-1 font-display text-sm font-bold text-[var(--expense-color)] tabular-nums">
          ₹24,600
        </p>
      </div>
      <div className="rounded-tile bg-[var(--surface-muted)] px-2 py-3">
        <p className="text-xs text-[var(--text-subtle)]">Net</p>
        <p className="mt-1 font-display text-sm font-bold tabular-nums">
          −₹16,600
        </p>
      </div>
    </div>
  </Surface>
)

const goals = [
  { name: 'Emergency fund', amount: '₹42,000 of ₹1,00,000', pct: 42 },
  { name: 'New laptop', amount: '₹28,500 of ₹75,000', pct: 38 },
]

export const GoalsMock = () => (
  <Surface>
    <p className="text-sm font-semibold">Savings goals</p>
    <div className="mt-4 space-y-4">
      {goals.map((goal) => (
        <div key={goal.name}>
          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="font-medium">{goal.name}</span>
            <span className="text-xs text-[var(--text-secondary)] tabular-nums">
              {goal.amount}
            </span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--surface-muted)]">
            <div
              className="h-full rounded-full bg-[var(--income-color)]"
              style={{ width: `${goal.pct}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  </Surface>
)

export const PwaMock = () => (
  <Surface>
    <div className="flex items-start gap-3">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-tile bg-[var(--accent-soft)] text-[var(--accent)]">
        <IconSmartphone className="size-5" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className="text-sm font-semibold">Install Budgee</p>
        <p className="mt-1 text-xs leading-5 text-[var(--text-secondary)]">
          Add to your home screen. Entries made offline sync when you are back.
        </p>
      </div>
    </div>
    <div className="mt-5 rounded-full bg-[var(--accent)] px-4 py-3 text-center text-sm font-semibold text-[var(--on-accent)]">
      Add to Home Screen
    </div>
    <div className="mt-3 flex items-center justify-between rounded-tile bg-[var(--surface-muted)] px-3 py-2.5 text-xs text-[var(--text-secondary)]">
      <span>Works on phone, tablet and desktop</span>
      <IconDownload aria-hidden="true" />
    </div>
  </Surface>
)

export const ExportMock = () => (
  <Surface>
    <p className="text-sm font-semibold">Export data</p>
    <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
      {[
        ['From', '01 Oct 2026'],
        ['To', '31 Oct 2026'],
      ].map(([k, v]) => (
        <div key={k} className="rounded-2xl border border-border/60 px-3 py-2">
          <p className="text-xs text-[var(--text-subtle)]">{k}</p>
          <p className="font-medium tabular-nums">{v}</p>
        </div>
      ))}
    </div>
    <div className="mt-3 flex items-center justify-between rounded-2xl bg-[var(--surface-muted)] px-3 py-2.5 text-sm">
      <span className="text-[var(--text-secondary)]">Income + expenses</span>
      <span className="inline-flex items-center gap-1.5 font-medium text-[var(--accent)]">
        <IconDownload /> Excel
      </span>
    </div>
  </Surface>
)
