import Amount from '@/shared/ui/Amount'
import ItemIcon from '@/shared/ui/ItemIcon'
import { formatTransactionDate } from '@/shared/utils/helper'
import { ROW_SUB, ROW_TITLE } from '@/shared/ui/rowStyle'

// The largest expenses of a month or a trip/group, with the same icon, date and note
// line as a transaction row. rows: [{ _id, category, icon, date, note, amount }]
const BiggestList = ({ rows }) => (
  <ul className="divide-y divide-border/60">
    {rows.map((t) => (
      <li key={t._id} className="flex items-center gap-3 py-2.5">
        <ItemIcon name={t.category} icon={t.icon} type="expense" />
        <div className="min-w-0 flex-1">
          <p className={ROW_TITLE}>{t.category}</p>
          <p className={ROW_SUB}>
            {formatTransactionDate(t.date, 'recent')}
            {t.note && ` · ${t.note}`}
          </p>
        </div>
        <Amount type="expense" value={t.amount} />
      </li>
    ))}
  </ul>
)

export default BiggestList
