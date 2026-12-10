import Money from './Money'
import ItemIcon from './ItemIcon'

// Ranked rows with an amount and a share bar: where money went or came from.
// rows: [{ name, amount }]. Share is each row's part of `total`.
const BreakdownList = ({ rows, total, type }) => (
  <ul className="space-y-3">
    {rows.map((row) => {
      const share = total > 0 ? Math.round((row.amount / total) * 100) : 0
      return (
        <li key={row.name}>
          <div className="flex items-center gap-2.5">
            <ItemIcon name={row.name} type={type} size="sm" />
            <span className="min-w-0 flex-1 truncate text-sm font-medium">
              {row.name}
            </span>
            <span className="text-xs text-muted-foreground">{share}%</span>
            <span className="text-sm font-semibold">
              <Money value={row.amount} plain />
            </span>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary"
              style={{ width: `${share}%` }}
            />
          </div>
        </li>
      )
    })}
  </ul>
)

export default BreakdownList
