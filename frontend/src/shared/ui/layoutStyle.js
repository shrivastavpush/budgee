// Page layout shared by every screen: sections stack with one gap, and list screens
// split into a summary column (5/12) and a list column (7/12) on wide screens.
export const STACK = 'space-y-6 lg:space-y-8'
export const SPLIT =
  'grid grid-cols-1 gap-6 tablet-wide:grid-cols-12 tablet-wide:items-start tablet-wide:gap-8'
export const SPLIT_SIDE = 'tablet-wide:col-span-5'
export const SPLIT_MAIN = 'tablet-wide:col-span-7'
// The summary column stays in view while the long list scrolls.
export const SPLIT_SIDE_STICKY = `tablet-wide:sticky tablet-wide:top-24 ${SPLIT_SIDE}`
// Cards of trips, groups or months side by side.
export const CARD_GRID =
  'grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3'
// Search box and filters above a list, inside its card.
export const FILTER_BAR = 'flex flex-wrap items-center gap-2 px-5 pb-3'
// Dialogs share one size.
export const MODAL_SIZE = 'max-h-[92vh] max-w-[28rem] overflow-y-auto'
// The part of a list card under its header and filters: clips row hovers to the card's
// rounded bottom without cutting off dropdowns that open from the filter bar.
export const LIST_BODY = 'overflow-hidden rounded-b-card'
