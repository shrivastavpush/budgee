// Category colours: fixed hues so neighbours never look alike; lightness comes from
// --cat-fill-* (vivid, ≥3:1 as fills). Use --cat-s/--cat-l via categoryTint(..., 'text')
// when the colour is the text itself. Grey = "Other".
const HUES = [158, 24, 268, 196, 338, 224]
export const categoryColor = (index, isOther = false) =>
  isOther
    ? 'var(--text-subtle)'
    : `hsl(${HUES[index % HUES.length]} var(--cat-fill-s) var(--cat-fill-l))`
