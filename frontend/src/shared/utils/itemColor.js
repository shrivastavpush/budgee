import { useCategoryLook } from '@/shared/store'
import { categoryTint, hueOf } from './categoryStyle'

export { hueOf }

// The colour a category, budget or rule is shown in (fills/bars): the one the user
// picked, else a stable one from its name. Uses --cat-fill-* (≥3:1).
export const useItemColor = (name, type) => {
  const look = useCategoryLook(name, type)
  return (
    categoryTint(look?.color) ??
    `hsl(${hueOf(name)} var(--cat-fill-s) var(--cat-fill-l))`
  )
}
