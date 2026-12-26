import { useEffect, useRef } from 'react'
import { Button } from '@/shared/ui/primitives/button'

// Loads the next page when scrolled into view; the button is the fallback (and the
// keyboard route).
const LoadMore = ({ loading, failed, onLoadMore }) => {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    // After a failure only the button retries: auto-loading would loop on a failing server.
    if (!el || loading || failed || !('IntersectionObserver' in window)) return
    const io = new IntersectionObserver(
      ([entry]) => entry.isIntersecting && onLoadMore(),
      { rootMargin: '800px' }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [loading, failed, onLoadMore])
  return (
    <div className="flex justify-center border-t border-border px-5 py-3">
      <Button
        ref={ref}
        size="sm"
        variant="outline"
        disabled={loading}
        onClick={onLoadMore}
      >
        {loading
          ? 'Loading…'
          : failed
            ? 'Couldn’t load. Try again'
            : 'Load more'}
      </Button>
    </div>
  )
}

export default LoadMore
