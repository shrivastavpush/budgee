import Chip from './Chip'

// Quick picks under a text field (category, source, rule name). Tap to fill it.
const SuggestionChips = ({ items, value, onPick }) => (
  <div className="mt-2 flex w-full flex-nowrap gap-1.5 overflow-x-auto overscroll-x-contain pb-1">
    {items.map((s) => (
      <Chip
        key={s}
        active={value === s}
        onClick={() => onPick(s)}
        className="shrink-0 whitespace-nowrap"
      >
        {s}
      </Chip>
    ))}
  </div>
)

export default SuggestionChips
