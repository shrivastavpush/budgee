import { Skeleton } from '@/shared/ui/primitives/skeleton'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/ui/primitives/card'
import {
  BreakdownSkeleton,
  CardHeaderSkeleton,
  RowsSkeleton,
  StatCardSkeleton,
} from '@/shared/ui/skeletons'

export const DashboardBodySkeleton = () => (
  <>
    <section className="grid gap-4 lg:grid-cols-3">
      <Card className="p-6 lg:col-span-2">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-muted-foreground">
              Total balance
            </p>
            <Skeleton className="mt-1 h-10 w-48 sm:h-12" />
            <Skeleton className="mt-2 h-5 w-64 max-w-full" />
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-8 w-24" />
            <Skeleton className="h-8 w-24" />
          </div>
        </div>
        <div className="mt-8">
          <Skeleton className="h-2 rounded-full" />
          <div className="mt-2 flex justify-between text-xs text-muted-foreground">
            <span>Income</span>
            <span>Expenses</span>
          </div>
        </div>
      </Card>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-1">
        <StatCardSkeleton />
        <StatCardSkeleton />
      </div>
    </section>

    <section className="grid gap-4 lg:grid-cols-3">
      <Card className="lg:col-span-2">
        <CardHeaderSkeleton
          title="Spending"
          description="Daily expenses, last 30 days"
        />
        <CardContent>
          <Skeleton className="h-[240px]" />
        </CardContent>
      </Card>
      <BreakdownSkeleton
        title="Top categories"
        description="Where your money went"
      />
    </section>

    <Card>
      <CardHeaderSkeleton title="Budgets" description="Monthly limits" />
      <div className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
        <Skeleton className="h-20" />
        <Skeleton className="h-20" />
        <Skeleton className="h-20" />
      </div>
    </Card>

    <section className="grid gap-4 lg:grid-cols-3">
      <Card className="overflow-hidden lg:col-span-2">
        <CardHeader className="pb-3">
          <div>
            <CardTitle>Recent activity</CardTitle>
            <CardDescription>Your latest transactions</CardDescription>
          </div>
        </CardHeader>
        <RowsSkeleton rows={5} />
      </Card>
      <BreakdownSkeleton title="Income sources" description="Last 30 days" />
    </section>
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
