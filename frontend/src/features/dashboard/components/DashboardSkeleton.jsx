import { Skeleton } from '@/shared/ui/primitives/skeleton'
import { Card } from '@/shared/ui/primitives/card'
import {
  CardHeaderSkeleton,
  CardSkeleton,
  HeroSkeleton,
} from '@/shared/ui/skeletons'

export const DashboardBodySkeleton = () => (
  <div className="grid grid-cols-1 gap-6 tablet-wide:grid-cols-12 tablet-wide:gap-8">
    {/* Heights measured from the real hero card (phone / tablet / desktop). */}
    <Skeleton className="h-[437px] rounded-card sm:h-[441px] tablet-wide:col-span-12 tablet-wide:h-[303px]" />
    <div className="min-w-0 space-y-6 tablet-wide:col-span-8 lg:space-y-8">
      <Skeleton className="h-[431px] rounded-card" />
      <section>
        <h2 className="type-title-lg mb-3">Last 3 months</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton
              key={i}
              className="h-[180px] rounded-card sm:h-[188px] lg:h-[204px]"
            />
          ))}
        </div>
      </section>
      <section>
        <h2 className="type-title-lg mb-3">Trips &amp; groups</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton
              key={i}
              className="h-[195px] rounded-card sm:h-[203px] lg:h-[219px]"
            />
          ))}
        </div>
      </section>
    </div>
    <Card className="tablet-wide:col-span-4">
      <CardHeaderSkeleton title="Budgets" description="Monthly limits" />
      <div className="grid gap-x-8 gap-y-5 p-5 sm:grid-cols-2 tablet-wide:grid-cols-1">
        <Skeleton className="h-[5.25rem]" />
        <Skeleton className="h-[5.25rem]" />
        <Skeleton className="h-[5.25rem]" />
      </div>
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
