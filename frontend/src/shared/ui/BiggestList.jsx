import Amount from '@/shared/ui/Amount'
import ItemIcon from '@/shared/ui/ItemIcon'

// The largest expenses of a month or a trip/group. rows: [{ _id, category, icon, date, amount }]
const BiggestList = ({ rows }) => (
  <ul className="divide-y divide-border">
    {rows.map((t) => (
      <li key={t._id} className="flex items-center gap-3 py-2.5">
        <ItemIcon name={t.category} icon={t.icon} type="expense" size="sm" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{t.category}</p>
          <p className="text-xs text-muted-foreground">
            {new Date(t.date).toLocaleDateString('en-IN', {
              day: 'numeric',
              month: 'short',
            })}
          </p>
        </div>
        <Amount type="expense" value={t.amount} />
      </li>
    ))}
  </ul>
)

export default BiggestList
