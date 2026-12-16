import { CHART_HEIGHT } from '@/shared/charts/chartConfig'
import { Skeleton } from '@/shared/ui/primitives/skeleton'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/ui/primitives/card'
import { FILTER_BAR } from '@/shared/ui/layoutStyle'

// Loading placeholders that reuse the real cards, grids, paddings and row
// heights, so nothing moves when the data arrives. Titles are real text; only
// values are skeletons.
export const StatCardSkeleton = () => (
  <Card className="flex flex-col items-start gap-3 p-4 sm:flex-row sm:items-center sm:gap-4 sm:p-5">
    <Skeleton className="size-11 shrink-0 rounded-control" />
    <div className="w-full min-w-0 flex-1 space-y-1">
      <Skeleton className="h-4 w-20" />
      <Skeleton className="h-7 w-28" />
    </div>
    <Skeleton className="hidden h-9 w-24 shrink-0 sm:block" />
  </Card>
)

export const CardHeaderSkeleton = ({
  title,
  description,
  descriptionClassName,
  children,
}) => (
  <CardHeader>
    <div>
      <CardTitle>{title}</CardTitle>
      <CardDescription className={descriptionClassName}>
        {description}
      </CardDescription>
      {children}
    </div>
  </CardHeader>
)

const RowsSkeleton = ({ rows = 5 }) => (
  <ul className="divide-y divide-border/60">
    {Array.from({ length: rows }, (_, i) => (
      <li key={i} className="flex items-center gap-3 px-5 py-3.5">
        <Skeleton className="size-11 shrink-0 rounded-tile" />
        <div className="min-w-0 flex-1 space-y-1">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-3 w-20" />
        </div>
        <Skeleton className="h-4 w-16" />
      </li>
    ))}
  </ul>
)

// Same wrapping as the real search + sort (+ category) row, so the list starts at
// the same height before and after loading. `category` mirrors the real condition.
const FilterBarSkeleton = ({ category = false }) => (
  <div className={FILTER_BAR}>
    <Skeleton className="h-10 min-w-40 flex-1" />
    <Skeleton className="h-10 w-36 shrink-0" />
    {category && (
      <Skeleton className="order-last h-10 w-full sm:order-none sm:w-40" />
    )}
  </div>
)

export const ListCardSkeleton = ({
  title,
  description,
  rows = 6,
  filters = false,
  category = false,
}) => (
  <Card className="overflow-hidden">
    <CardHeader className="pb-3">
      <div>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </div>
    </CardHeader>
    {filters && <FilterBarSkeleton category={category} />}
    <RowsSkeleton rows={rows} />
  </Card>
)

// The Recurring summary card: a figure and three label/value rows.
export const SummaryCardSkeleton = ({ description }) => (
  <Card>
    <CardHeader>
      <div>
        <CardDescription>{description}</CardDescription>
        <Skeleton className="mt-1 h-9 w-32" />
      </div>
    </CardHeader>
    <CardContent className="space-y-3">
      <Skeleton className="h-5 w-full" />
      <Skeleton className="h-5 w-full" />
      <div className="border-t border-border pt-3">
        <Skeleton className="h-5 w-full" />
      </div>
    </CardContent>
  </Card>
)

export const ChartCardSkeleton = ({
  title,
  description,
  height = CHART_HEIGHT,
  figure = false,
}) => (
  <Card className="lg:col-span-2">
    <CardHeaderSkeleton title={title} description={description}>
      {figure && <Skeleton className="mt-1 h-9 w-32" />}
    </CardHeaderSkeleton>
    <CardContent>
      <Skeleton style={{ height }} />
    </CardContent>
  </Card>
)

// A whole card as a placeholder: the real card surface (same radius, shadow and padding)
// holding a few shimmer lines, so when data arrives only the inside of the card changes.
// Pass `className` for the measured height.
export const CardSkeleton = ({ lines = 3, className, style, children }) => (
  <Card data-card className={className} style={style} aria-hidden="true">
    <div className="space-y-3 p-6">
      {children ??
        Array.from({ length: lines }, (_, i) => (
          <Skeleton
            key={i}
            className={
              i === 0 ? 'h-5 w-32' : i % 2 ? 'h-4 w-full' : 'h-4 w-2/3'
            }
          />
        ))}
    </div>
  </Card>
)

// The dashboard hero while loading: the same dark ink card, with faint light bars.
export const HeroSkeleton = ({ className }) => (
  <Card
    data-card
    aria-hidden="true"
    className={`border-0 [background:var(--dashboard-hero-bg)] p-7 [box-shadow:var(--dashboard-hero-shadow)] sm:p-10 ${className ?? ''}`}
  >
    <div className="animate-pulse space-y-4">
      <div className="h-4 w-40 rounded-full bg-white/10" />
      <div className="h-14 w-72 max-w-full rounded-control bg-white/10" />
      <div className="h-8 w-36 rounded-full bg-white/10" />
    </div>
  </Card>
)
