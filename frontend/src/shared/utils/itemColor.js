import { useCategoryLook } from '@/shared/store'
import { categoryTint, hueOf } from './categoryStyle'

export { hueOf }

// The colour a category, budget or rule is shown in: the one the user picked, else a
// stable one derived from its name. Lightness comes from the theme (--cat-s / --cat-l).
export const useItemColor = (name, type) => {
  const look = useCategoryLook(name, type)
  return (
    categoryTint(look?.color) ?? `hsl(${hueOf(name)} var(--cat-s) var(--cat-l))`
  )
}
