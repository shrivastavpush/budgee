import Button from '@/shared/ui/Button'
import SegmentedControl from '@/shared/ui/SegmentedControl'
import { TextField } from '@/shared/ui/primitives/text-field'

const KINDS = [
  { value: 'trip', label: 'Trip' },
  { value: 'group', label: 'Group' },
]

const QuickGroup = ({ name, kind, onNameChange, onKindChange, onCancel }) => (
  <div className="space-y-3 rounded-control border border-border p-3">
    <TextField
      label="New trip or group"
      id="quick-group-name"
      type="text"
      maxLength={60}
      placeholder="Goa trip"
      value={name}
      onChange={(e) => onNameChange(e.target.value)}
      required
    />
    <SegmentedControl
      label="Kind"
      options={KINDS}
      value={kind}
      onChange={onKindChange}
    />
    <p className="text-sm text-muted-foreground">
      It will be created when you add this transaction.
    </p>
    <Button
      type="button"
      variant="outline"
      className="sm:w-auto"
      onClick={onCancel}
    >
      Cancel
    </Button>
  </div>
)

export default QuickGroup
