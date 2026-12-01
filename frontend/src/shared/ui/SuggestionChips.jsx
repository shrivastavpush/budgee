import Chip from './Chip'

// Quick picks under a text field (category, source, rule name). Tap to fill it.
const SuggestionChips = ({ items, value, onPick }) => (
  <div className="mt-2 flex flex-wrap gap-1.5">
    {items.map((s) => (
      <Chip key={s} active={value === s} onClick={() => onPick(s)}>
        {s}
      </Chip>
    ))}
  </div>
)

export default SuggestionChips
