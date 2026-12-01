import {
  LuDownload,
  LuTrendingDown,
  LuTrendingUp,
} from '../../../shared/utils/icons'

const bars = [38, 62, 48, 78, 54, 88, 66, 100]

const Surface = ({ children, className = '' }) => (
  <div
    className={`rounded-card border border-[var(--border)] bg-[var(--surface)] p-5 ${className}`}
  >
    {children}
  </div>
)

export const HeroMock = () => (
  <Surface data-hero-mock className="w-full max-w-md">
    <div className="flex items-center justify-between text-sm">
      <span className="font-medium text-[var(--text-secondary)]">
        Total balance
      </span>
      <span className="rounded-md bg-[var(--surface-muted)] px-2 py-0.5 text-xs font-medium text-[var(--text-secondary)]">
        This month
      </span>
    </div>
    <p className="mt-2 text-4xl font-semibold tracking-tight tabular-nums">
      ₹<span data-count>84,250</span>
    </p>
    <div className="mt-5 grid grid-cols-2 gap-3 text-sm">
      <div className="rounded-control bg-[var(--surface-muted)] p-3">
        <p className="flex items-center gap-1.5 text-[var(--text-secondary)]">
          <LuTrendingUp className="text-[var(--income-color)]" /> Income
        </p>
        <p className="mt-1 font-semibold tabular-nums">₹1,20,000</p>
      </div>
      <div className="rounded-control bg-[var(--surface-muted)] p-3">
        <p className="flex items-center gap-1.5 text-[var(--text-secondary)]">
          <LuTrendingDown className="text-[var(--expense-color)]" /> Expenses
        </p>
        <p className="mt-1 font-semibold tabular-nums">₹35,750</p>
      </div>
    </div>
    <div className="mt-5 flex h-24 items-end gap-2">
      {bars.map((h, i) => (
        <div
          key={i}
          data-bar
          className="flex-1 origin-bottom rounded-t-md bg-[var(--accent)]"
          style={{ height: `${h}%`, opacity: i === bars.length - 1 ? 1 : 0.35 }}
        />
      ))}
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

const cats = [
  { name: 'Rent', pct: 50 },
  { name: 'Food', pct: 26 },
  { name: 'Travel', pct: 14 },
  { name: 'Bills', pct: 10 },
]

export const CategoriesMock = () => (
  <Surface>
    <p className="text-sm font-semibold">Spending by category</p>
    <div className="mt-4 space-y-4">
      {cats.map((c) => (
        <div key={c.name}>
          <div className="mb-1.5 flex justify-between text-sm">
            <span>{c.name}</span>
            <span className="text-[var(--text-secondary)] tabular-nums">
              {c.pct}%
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-[var(--surface-muted)]">
            <div
              data-fill
              className="h-full origin-left rounded-full bg-[var(--accent)]"
              style={{ width: `${c.pct}%` }}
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
        <div
          key={k}
          className="rounded-control border border-[var(--border)] px-3 py-2"
        >
          <p className="text-xs text-[var(--text-subtle)]">{k}</p>
          <p className="font-medium tabular-nums">{v}</p>
        </div>
      ))}
    </div>
    <div className="mt-3 flex items-center justify-between rounded-control bg-[var(--surface-muted)] px-3 py-2.5 text-sm">
      <span className="text-[var(--text-secondary)]">Income + expenses</span>
      <span className="inline-flex items-center gap-1.5 font-medium text-[var(--accent)]">
        <LuDownload /> Excel
      </span>
    </div>
  </Surface>
)
