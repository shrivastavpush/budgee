import { Skeleton } from '@/shared/ui/primitives/skeleton'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/ui/primitives/card'
import { CardHeaderSkeleton, RowsSkeleton } from '@/shared/ui/skeletons'

export const DashboardBodySkeleton = () => (
  <>
    <Skeleton className="h-64 rounded-3xl sm:h-72" />
    <Card>
      <CardHeaderSkeleton title="Spending" description="Last 30 days" />
      <CardContent>
        <Skeleton className="mb-5 h-10 max-w-xs" />
        <Skeleton className="h-[220px]" />
      </CardContent>
    </Card>
    <Card>
      <CardHeaderSkeleton title="Budgets" description="Monthly limits" />
      <div className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
        <Skeleton className="h-20" />
        <Skeleton className="h-20" />
        <Skeleton className="h-20" />
      </div>
    </Card>
    <Card className="overflow-hidden">
      <CardHeader className="pb-3">
        <div>
          <CardTitle>Recent activity</CardTitle>
          <CardDescription>Your latest transactions</CardDescription>
        </div>
      </CardHeader>
      <RowsSkeleton rows={5} />
    </Card>
  </>
)

// Full-page version (greeting + body) for the route-level Suspense fallback.
export const DashboardPageSkeleton = () => (
  <div className="space-y-6">
    <header>
      <Skeleton className="h-5 w-40" />
      <Skeleton className="mt-1 h-8 w-64 sm:h-9" />
    </header>
    <DashboardBodySkeleton />
  </div>
)
