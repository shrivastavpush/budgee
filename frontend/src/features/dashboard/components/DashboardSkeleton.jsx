import { Skeleton } from '@/shared/ui/primitives/skeleton'
import { Card } from '@/shared/ui/primitives/card'
import { DUE_HINT_KEY } from '@/features/recurring/components/DueSoon'
import {
  CardHeaderSkeleton,
  CardSkeleton,
  HeroSkeleton,
} from '@/shared/ui/skeletons'

const dueHint = () => {
  try {
    return Number(localStorage.getItem(DUE_HINT_KEY)) || 0
  } catch {
    return 0
  }
}

export const DashboardBodySkeleton = () => {
  const due = dueHint()
  return (
    <div className="grid grid-cols-1 gap-6 tablet-wide:grid-cols-12 tablet-wide:gap-8">
      {/* Heights measured from the real hero card (phone / tablet / desktop). */}
      <HeroSkeleton className="h-[437px] sm:h-[441px] tablet-wide:col-span-12 tablet-wide:h-[303px]" />
      {due > 0 && (
        <CardSkeleton
          className="tablet-wide:col-span-12"
          style={{ height: 70 + due * 42 }}
        />
      )}
      <div className="min-w-0 space-y-6 tablet-wide:col-span-8 lg:space-y-8">
        <CardSkeleton className="h-[431px]" />
        <section>
          <h2 className="type-title-lg mb-3">Last 3 months</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <CardSkeleton
                key={i}
                className="h-[180px] sm:h-[188px] lg:h-[204px]"
              />
            ))}
          </div>
        </section>
        <section>
          <h2 className="type-title-lg mb-3">Trips &amp; groups</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <CardSkeleton
                key={i}
                className="h-[195px] sm:h-[203px] lg:h-[219px]"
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
}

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
