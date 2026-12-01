// Palette tokens a category can carry (kept in sync with the API's allowed list).
// Hue per token; lightness/saturation come from the theme so every colour stays
// readable in light and dark.
export const CATEGORY_COLORS = [
  { token: 'green', hue: 152 },
  { token: 'blue', hue: 215 },
  { token: 'violet', hue: 262 },
  { token: 'rose', hue: 340 },
  { token: 'orange', hue: 24 },
  { token: 'amber', hue: 40 },
  { token: 'cyan', hue: 190 },
  { token: 'slate', hue: null },
]

// CSS colour for a token, or null when the category has none.
export const categoryTint = (token) => {
  const entry = CATEGORY_COLORS.find((c) => c.token === token)
  if (!entry) return null
  return entry.hue === null
    ? 'var(--text-subtle)'
    : `hsl(${entry.hue} var(--cat-s) var(--cat-l))`
}

// A handful of emoji to pick from; "Auto" (null) derives one from the name.
export const CATEGORY_EMOJI = [
  '🍔',
  '🛒',
  '🏠',
  '🚗',
  '💡',
  '🛍️',
  '🩺',
  '🎬',
  '✈️',
  '📚',
  '🎓',
  '🐶',
  '💅',
  '🏋️',
  '📱',
  '🎮',
  '💼',
  '💻',
  '📈',
  '🎁',
  '☕',
  '🍕',
  '⛽',
  '🧾',
]
