import { useCategoryLook } from '@/shared/store'
import { categoryTint } from './categoryStyle'

// Stable hue per name, so uncoloured categories still get their own colour.
export const hueOf = (text = '') =>
  [...text].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7)

// The colour a category, budget or rule is shown in: the one the user picked, else a
// stable one derived from its name. Lightness comes from the theme (--cat-s / --cat-l).
export const useItemColor = (name, type) => {
  const look = useCategoryLook(name, type)
  return (
    categoryTint(look?.color) ?? `hsl(${hueOf(name)} var(--cat-s) var(--cat-l))`
  )
}
