import { IconSpinner } from '@/shared/utils/icons'

// The spinner that follows the finger during pull-to-refresh (installed app).
const PullIndicator = ({ pull, refreshing }) => {
  if (pull <= 0 && !refreshing) return null
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed top-[calc(env(safe-area-inset-top)+3.5rem)] left-1/2 z-20"
      style={{
        transform: `translate(-50%, ${pull - 36}px)`,
        opacity: Math.min(1, pull / 40),
      }}
    >
      <span className="flex size-9 items-center justify-center rounded-full border border-border bg-card shadow-float">
        <IconSpinner
          className={refreshing ? 'animate-spin' : ''}
          style={{
            transform: refreshing ? undefined : `rotate(${pull * 4}deg)`,
          }}
        />
      </span>
    </div>
  )
}

export default PullIndicator
