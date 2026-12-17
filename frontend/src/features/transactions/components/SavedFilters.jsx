import { useContext, useState } from 'react'
import { IconPlus, IconX } from '@/shared/utils/icons'
import { UserContext } from '@/features/auth/context/UserContextValue'
import { storage } from '@/shared/utils/safeStorage'
import Chip from '@/shared/ui/Chip'
import IconButton from '@/shared/ui/IconButton'
import {
  addSaved,
  isSaved,
  parseSaved,
  removeSaved,
  savable,
} from '../savedFilters'

const KEYS = ['type', 'q', 'category', 'groupId', 'min', 'max', 'sort']

// One-tap filters you use often (kept on this device, per account). Applying one sets
// exactly its fields and clears the other non-date filters.
const SavedFilters = ({ filters, onApply }) => {
  const { user } = useContext(UserContext)
  const storeKey = `budgee-saved-filters-${user?._id}`
  const [list, setList] = useState(() => parseSaved(storage.get(storeKey)))
  const persist = (next) => {
    setList(next)
    storage.set(storeKey, JSON.stringify(next))
  }
  const canSave = Boolean(savable(filters)) && !isSaved(list, filters)
  if (!list.length && !canSave) return null

  return (
    <div className="flex flex-wrap items-center gap-2 px-5 pb-3">
      {list.map((f) => (
        <span key={f.id} className="inline-flex items-center">
          <Chip
            active={isSaved([f], filters)}
            onClick={() =>
              onApply(
                Object.fromEntries(KEYS.map((k) => [k, f.filters[k] ?? '']))
              )
            }
          >
            {f.name}
          </Chip>
          <IconButton
            size="sm"
            icon={IconX}
            label={`Remove saved filter ${f.name}`}
            onClick={() => persist(removeSaved(list, f.id))}
          />
        </span>
      ))}
      {canSave && (
        <Chip onClick={() => persist(addSaved(list, filters))}>
          <IconPlus aria-hidden="true" className="mr-1" /> Save this filter
        </Chip>
      )}
    </div>
  )
}

export default SavedFilters
