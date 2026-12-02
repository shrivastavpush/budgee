import { Skeleton } from '@/shared/ui/primitives/skeleton'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/ui/primitives/card'
import { CHART_HEIGHT } from '@/shared/charts/chartConfig'
import { CardHeaderSkeleton, RowsSkeleton } from '@/shared/ui/skeletons'

export const DashboardBodySkeleton = () => (
  <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
    {/* Heights measured from the real hero card (phone / tablet / desktop). */}
    <Skeleton className="h-[297px] rounded-card sm:h-[321px] lg:col-span-12 lg:h-[197px]" />
    <Card className="lg:col-span-8">
      <CardHeaderSkeleton
        title="Spending"
        description="Last 30 days"
        descriptionClassName="flex min-h-5 items-center"
      />
      <CardContent>
        <Skeleton className="mb-5 h-12 pointer-coarse:h-[3.25rem]" />
        <Skeleton style={{ height: CHART_HEIGHT }} />
      </CardContent>
    </Card>
    <Card className="lg:col-span-4 lg:row-span-2">
      <CardHeaderSkeleton title="Budgets" description="Monthly limits" />
      <div className="grid gap-x-8 gap-y-5 p-5 sm:grid-cols-2 lg:grid-cols-1">
        <Skeleton className="h-[5.25rem]" />
        <Skeleton className="h-[5.25rem]" />
        <Skeleton className="h-[5.25rem]" />
      </div>
    </Card>
    <Card className="overflow-hidden lg:col-span-8">
      <CardHeader className="pb-3">
        <div>
          <CardTitle>Recent activity</CardTitle>
          <CardDescription>Your latest transactions</CardDescription>
        </div>
      </CardHeader>
      <RowsSkeleton rows={5} />
    </Card>
  </div>
)

// Full-page version (greeting + body) for the route-level Suspense fallback.
export const DashboardPageSkeleton = () => (
  <div className="space-y-6 lg:space-y-8">
    <header>
      <Skeleton className="h-5 w-40" />
      <Skeleton className="mt-1 h-8 w-64 sm:h-9" />
    </header>
    <DashboardBodySkeleton />
  </div>
)
