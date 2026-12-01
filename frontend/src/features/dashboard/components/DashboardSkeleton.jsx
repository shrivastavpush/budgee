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
  <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
    <Skeleton className="h-64 rounded-card sm:h-72 lg:col-span-8" />
    <div className="hidden gap-4 lg:col-span-4 lg:grid">
      <Skeleton className="h-full rounded-card" />
      <Skeleton className="h-full rounded-card" />
    </div>
    <Card className="lg:col-span-8">
      <CardHeaderSkeleton title="Spending" description="Last 30 days" />
      <CardContent>
        <Skeleton className="mb-5 h-10 max-w-xs" />
        <Skeleton className="h-[220px]" />
      </CardContent>
    </Card>
    <Card className="lg:col-span-4">
      <CardHeaderSkeleton title="Budgets" description="Monthly limits" />
      <div className="grid gap-4 p-5">
        <Skeleton className="h-16" />
        <Skeleton className="h-16" />
        <Skeleton className="h-16" />
      </div>
    </Card>
    <Card className="overflow-hidden lg:col-span-12">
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
