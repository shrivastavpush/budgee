import { useItemColor } from '@/shared/utils/itemColor'
import { usePrivacy } from '@/shared/privacy/usePrivacy'
import { MASKED_SHARE, MaskedFill } from '@/shared/privacy/PrivacyMask'
import Money from './Money'
import ItemIcon from './ItemIcon'

const Row = ({ row, share, type }) => {
  const color = useItemColor(row.name, type)
  const { hidden } = usePrivacy()
  return (
    <li>
      <div className="flex items-center gap-2.5">
        <ItemIcon name={row.name} type={type} size="sm" />
        <span className="min-w-0 flex-1 truncate text-sm font-medium">
          {row.name}
        </span>
        <span className="text-xs text-muted-foreground">
          {hidden ? MASKED_SHARE : `${share}%`}
        </span>
        <span className="font-display text-sm font-bold">
          <Money value={row.amount} plain />
        </span>
      </div>
      <div
        aria-hidden="true"
        className="mt-1.5 h-2 overflow-hidden rounded-full bg-surface-container-high"
      >
        {hidden ? (
          <MaskedFill />
        ) : (
          <div
            className="h-full rounded-full"
            style={{ width: `${share}%`, background: color }}
          />
        )}
      </div>
    </li>
  )
}

// Ranked rows with an amount and a share bar: where money went or came from.
// rows: [{ name, amount }]. Share is each row's part of `total`.
const BreakdownList = ({ rows, total, type }) => (
  <ul className="space-y-3">
    {rows.map((row) => (
      <Row
        key={row.name}
        row={row}
        type={type}
        share={total > 0 ? Math.round((row.amount / total) * 100) : 0}
      />
    ))}
  </ul>
)

export default BreakdownList
