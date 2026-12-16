// Page layout shared by every screen: sections stack with one gap, and list screens
// split into a summary column (5/12) and a list column (7/12) on wide screens.
export const STACK = 'space-y-6 lg:space-y-8'
export const SPLIT =
  'grid grid-cols-1 gap-6 tablet-wide:grid-cols-12 tablet-wide:items-start tablet-wide:gap-8'
export const SPLIT_SIDE = 'tablet-wide:col-span-5'
export const SPLIT_MAIN = 'tablet-wide:col-span-7'
