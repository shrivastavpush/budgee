import { Link } from 'react-router-dom'
import { IconArrowRight, IconChevronLeft } from '@/shared/utils/icons'
import { Button } from '@/shared/ui/primitives/button'

// The two link shapes used across the app, so they look and read the same everywhere.

// Back to the parent screen, named ("‹ Trips & groups"), never a bare "Back".
export const BackLink = ({ to, children }) => (
  <Button asChild variant="ghost" size="sm" className="-ml-3 self-start">
    <Link to={to}>
      <IconChevronLeft aria-hidden="true" /> {children}
    </Link>
  </Button>
)

// "See more of this" at the end of a card or section header: "All expenses ›".
export const SectionLink = ({ to, children, className }) => (
  <Button asChild variant="ghost" size="sm" className={className}>
    <Link to={to}>
      {children} <IconArrowRight aria-hidden="true" />
    </Link>
  </Button>
)
