// Palette tokens a category can carry (kept in sync with the API's allowed list).
// Hue per token; lightness/saturation come from the theme:
//   --cat-fill-*  charts, swatches, bars (≥3:1)
//   --cat-s/l     text (WCAG AA)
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

const PALETTE_HUES = CATEGORY_COLORS.map((c) => c.hue).filter((h) => h !== null)

// Stable palette hue per name, so uncoloured categories still get their own colour
// without drifting outside the palette.
export const hueOf = (text = '') =>
  PALETTE_HUES[
    [...text].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 9973, 7) %
      PALETTE_HUES.length
  ]

const hslFor = (hue, role) =>
  role === 'text'
    ? `hsl(${hue} var(--cat-s) var(--cat-l))`
    : `hsl(${hue} var(--cat-fill-s) var(--cat-fill-l))`

// CSS colour for a token. role "fill" (default) for swatches/charts; "text" for labels.
export const categoryTint = (token, role = 'fill') => {
  const entry = CATEGORY_COLORS.find((c) => c.token === token)
  if (!entry) return null
  return entry.hue === null ? 'var(--text-subtle)' : hslFor(entry.hue, role)
}
