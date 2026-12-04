import { IconChevronLeft, IconChevronRight } from '@/shared/utils/icons'

// The one-time "you can swipe these rows" tip shown above a list (see useHint).
const SwipeHint = ({ onDismiss, children }) => (
  <div
    role="note"
    className="flex items-center gap-2 border-y border-border bg-accent-soft px-5 py-2.5 text-xs text-primary-strong first:border-t-0"
  >
    <IconChevronRight aria-hidden="true" className="shrink-0 text-base" />
    <span className="flex-1">{children}</span>
    <IconChevronLeft aria-hidden="true" className="shrink-0 text-base" />
    <button
      type="button"
      onClick={onDismiss}
      className="ml-1 cursor-pointer rounded-full px-2.5 py-1 font-semibold outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
    >
      Got it
    </button>
  </div>
)

export default SwipeHint
