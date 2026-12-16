import { useLocation } from 'react-router-dom'
import { Skeleton } from '@/shared/ui/primitives/skeleton'
import { CardSkeleton, StatCardSkeleton } from '@/shared/ui/skeletons'
import { DashboardPageSkeleton } from '@/features/dashboard/components/DashboardSkeleton'
import { STACK } from '@/shared/ui/layoutStyle'

const PageSkeleton = () => {
  const { pathname } = useLocation()
  if (pathname === '/dashboard') return <DashboardPageSkeleton />
  return (
    <div className={STACK} aria-hidden="true">
      <div className="space-y-2">
        <Skeleton className="h-8 w-40 sm:h-9" />
        <Skeleton className="h-5 w-72 max-w-full" />
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="grid grid-cols-2 content-start gap-4 lg:col-span-1 lg:grid-cols-1">
          <StatCardSkeleton />
          <StatCardSkeleton />
          <div className="col-span-2 lg:col-span-1">
            <StatCardSkeleton />
          </div>
        </div>
        <CardSkeleton className="h-80 lg:col-span-2" />
      </div>
      <CardSkeleton className="h-72" />
    </div>
  )
}

export default PageSkeleton
