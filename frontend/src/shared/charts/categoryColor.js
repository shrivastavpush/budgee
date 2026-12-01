// Category colours: fixed hues so neighbours never look alike; lightness comes from the
// theme (--cat-s / --cat-l) so they stay readable on light and dark. The grey slot
// is for "Other".
const HUES = [152, 36, 262, 190, 340, 215]
export const categoryColor = (index, isOther = false) =>
  isOther
    ? 'var(--text-subtle)'
    : `hsl(${HUES[index % HUES.length]} var(--cat-s) var(--cat-l))`
