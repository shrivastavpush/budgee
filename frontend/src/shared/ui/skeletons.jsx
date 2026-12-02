import { CHART_HEIGHT } from '@/shared/charts/chartConfig'
import { Skeleton } from '@/shared/ui/primitives/skeleton'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/ui/primitives/card'

// Loading placeholders that reuse the real cards, grids, paddings and row
// heights, so nothing moves when the data arrives. Titles are real text; only
// values are skeletons.
export const StatCardSkeleton = () => (
  <Card className="flex flex-col items-start gap-3 p-4 sm:flex-row sm:items-center sm:gap-4 sm:p-5">
    <Skeleton className="size-11 shrink-0 rounded-2xl" />
    <div className="w-full min-w-0 flex-1 space-y-1">
      <Skeleton className="h-4 w-20" />
      <Skeleton className="h-7 w-28" />
    </div>
    <Skeleton className="hidden h-9 w-24 shrink-0 sm:block" />
  </Card>
)

export const CardHeaderSkeleton = ({ title, description }) => (
  <CardHeader>
    <div>
      <CardTitle>{title}</CardTitle>
      <CardDescription>{description}</CardDescription>
    </div>
  </CardHeader>
)

export const RowsSkeleton = ({ rows = 5 }) => (
  <ul className="divide-y divide-border">
    {Array.from({ length: rows }, (_, i) => (
      <li key={i} className="flex items-center gap-3 px-5 py-3">
        <Skeleton className="size-10 shrink-0 rounded-control" />
        <div className="min-w-0 flex-1 space-y-1">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-3 w-20" />
        </div>
        <Skeleton className="h-4 w-16" />
      </li>
    ))}
  </ul>
)

export const ListCardSkeleton = ({ title, description, rows = 6 }) => (
  <Card className="overflow-hidden">
    <CardHeader className="pb-3">
      <div>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </div>
    </CardHeader>
    <RowsSkeleton rows={rows} />
  </Card>
)

export const ChartCardSkeleton = ({
  title,
  description,
  height = CHART_HEIGHT,
  figure = false,
}) => (
  <Card className="lg:col-span-2">
    <CardHeaderSkeleton title={title} description={description} />
    {figure && <Skeleton className="mx-5 mt-1 h-9 w-32" />}
    <CardContent>
      <Skeleton style={{ height }} />
    </CardContent>
  </Card>
)
