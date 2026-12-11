import { IconDownload } from '@/shared/utils/icons.jsx'

const Surface = ({ children, className = '' }) => (
  <div
    className={`rounded-card border border-border/60 bg-[var(--surface)] p-5 shadow-card ${className}`}
  >
    {children}
  </div>
)

export const HeroMock = () => (
  <div
    data-hero-mock
    className="w-full max-w-md overflow-hidden rounded-card bg-[linear-gradient(135deg,var(--accent),var(--accent-strong))] p-6 text-primary-foreground shadow-accent"
  >
    <div className="lg:grid lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-center lg:gap-6">
      <div>
        <p className="text-sm font-medium opacity-80">All-time expenses</p>
        <p className="mt-1 text-4xl font-semibold tracking-tight tabular-nums">
          ₹<span data-count>35,750</span>
        </p>
        <p className="mt-2 text-sm opacity-80">
          ₹12,400 of it in the last 30 days.
        </p>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 text-sm lg:mt-0">
        <div className="rounded-2xl bg-[color-mix(in_srgb,var(--on-accent)_14%,transparent)] px-4 py-3">
          <p className="text-xs font-medium opacity-80">All-time income</p>
          <p className="mt-1 text-lg font-semibold tabular-nums">₹1,20,000</p>
        </div>
        <div className="rounded-2xl bg-[color-mix(in_srgb,var(--on-accent)_14%,transparent)] px-4 py-3">
          <p className="text-xs font-medium opacity-80">All-time net balance</p>
          <p className="mt-1 text-lg font-semibold tabular-nums">₹84,250</p>
        </div>
      </div>
    </div>
  </div>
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
