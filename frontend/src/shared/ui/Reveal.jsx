import { useEffect, useState } from 'react'
import { cn } from '@/shared/lib/utils'

// Skeleton -> content without a jump. While `ready` is false only the skeleton shows
// (in the flow, so it reserves the space). Once ready, the content takes the flow and
// fades in while the skeleton fades out on top of it, then is removed. Use it inside
// the same grid slot the real card occupies, so the page never re-lays out.
const FADE_MS = 260

const Reveal = ({ ready, skeleton = null, children, className }) => {
  const [settled, setSettled] = useState(false)
  useEffect(() => {
    if (!ready) return
    const id = setTimeout(() => setSettled(true), FADE_MS)
    return () => clearTimeout(id)
  }, [ready])

  return (
    <div className={cn('relative', className)}>
      {ready && <div className="reveal-in">{children}</div>}
      {skeleton && (!ready || !settled) && (
        <div
          aria-hidden="true"
          className={
            ready
              ? 'reveal-out pointer-events-none absolute inset-0 overflow-hidden'
              : undefined
          }
        >
          {skeleton}
        </div>
      )}
    </div>
  )
}

export default Reveal
