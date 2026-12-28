import { useEffect, useRef } from 'react'
import { Dialog as DialogPrimitive } from 'radix-ui'
import { animateSpring, haptic, rubberBand, SPRINGS } from '@/shared/motion'
import { IconX } from '@/shared/utils/icons'
import { cn } from '@/shared/lib/utils'
import IconTile from '@/shared/ui/IconTile'

// Back button (and the Android back gesture) closes an open dialog instead of leaving the
// page: opening pushes one history entry, Back pops it and closes. If the dialog is closed
// any other way (X, swipe, Esc) the entry is removed again so history stays clean.
// The pending removal is deferred a tick so StrictMode's mount/unmount/mount (and one
// dialog replacing another) reuses the entry instead of racing history.back().
let pendingBack = null
const useBackToClose = (active, close) => {
  const closeRef = useRef(close)
  useEffect(() => {
    closeRef.current = close
  })

  useEffect(() => {
    if (!active) return
    if (pendingBack) {
      clearTimeout(pendingBack)
      pendingBack = null
    } else {
      // Keep the router's own state (its index) so it sees Back as "same page".
      history.pushState({ ...history.state, __modal: true }, '')
    }
    let poppedByUser = false
    const onPop = () => {
      poppedByUser = true
      closeRef.current?.()
    }
    window.addEventListener('popstate', onPop)
    return () => {
      window.removeEventListener('popstate', onPop)
      if (poppedByUser) return
      pendingBack = setTimeout(() => {
        pendingBack = null
        if (history.state?.__modal) history.back()
      }, 0)
    }
  }, [active])
}

// historyBack={false} for dialogs whose open state already lives in the URL (auth).
const Dialog = ({ open, onOpenChange, historyBack = true, ...props }) => {
  useBackToClose(Boolean(open) && historyBack, () => onOpenChange?.(false))
  return (
    <DialogPrimitive.Root
      data-slot="dialog"
      open={open}
      onOpenChange={onOpenChange}
      {...props}
    />
  )
}
const DialogTitle = ({ className, ...props }) => (
  <DialogPrimitive.Title
    className={cn('type-title-lg', className)}
    {...props}
  />
)
const DialogDescription = ({ className, ...props }) => (
  <DialogPrimitive.Description
    className={cn('text-sm text-muted-foreground', className)}
    {...props}
  />
)

const DialogOverlay = ({ className, ...props }) => (
  <DialogPrimitive.Overlay
    data-slot="dialog-overlay"
    className={cn(
      'fixed inset-0 z-50 bg-[var(--overlay)] backdrop-blur-sm',
      className
    )}
    {...props}
  />
)

// Phone sheets can be dragged down to dismiss (handle at the top). The drag is
// applied straight to the element's style, so it follows the finger with no re-renders.
const DISMISS_DISTANCE = 110
const DISMISS_VELOCITY = 0.6 // px per ms

const useSheetDrag = (sheetRef, closeRef) => {
  const drag = useRef(null)

  const onPointerDown = (e) => {
    const el = sheetRef.current
    if (!el) return
    e.currentTarget.setPointerCapture(e.pointerId)
    el.style.animation = 'none'
    el.style.transition = 'none'
    drag.current = {
      y: e.clientY,
      t: performance.now(),
      dy: 0,
      v: 0,
      armed: false,
    }
    haptic('tick')
  }

  const onPointerMove = (e) => {
    const d = drag.current
    if (!d) return
    // Down follows the finger; up (past the resting place) pushes back like rubber.
    const raw = e.clientY - d.y
    const dy = raw >= 0 ? raw : -rubberBand(-raw, 28, 0.7)
    const now = performance.now()
    d.v = (dy - d.dy) / Math.max(now - d.t, 1)
    d.dy = dy
    d.t = now
    sheetRef.current.style.transform = `translateY(${dy}px)`
    const armed = dy > DISMISS_DISTANCE
    if (armed !== d.armed) haptic(armed ? 'select' : 'tick') // release now to close
    d.armed = armed
  }

  const onPointerUp = () => {
    const d = drag.current
    const el = sheetRef.current
    drag.current = null
    if (!d || !el) return
    // A flick counts only if the finger was still moving when it lifted.
    const flick = performance.now() - d.t < 80 && d.v > DISMISS_VELOCITY
    const dismiss = d.dy > DISMISS_DISTANCE || (flick && d.dy > 24)
    const height = el.offsetHeight
    // Spring carries the release velocity: a flick keeps going, a short drag settles back.
    animateSpring({
      from: d.dy,
      to: dismiss ? height : 0,
      velocity: d.v * 1000,
      ...(dismiss ? SPRINGS.sheetClose : SPRINGS.sheetBack),
      onUpdate: (y) => {
        el.style.transform = `translateY(${y}px)`
      },
      onDone: () => {
        if (dismiss) {
          closeRef.current?.click()
        } else {
          el.style.transform = ''
          el.style.animation = ''
        }
      },
    })
  }

  return {
    onPointerDown,
    onPointerMove,
    onPointerUp,
    onPointerCancel: onPointerUp,
  }
}

// clearOverlay: no dimming, so changes made inside (e.g. theme) are visible behind.
const DialogContent = ({
  className,
  children,
  showClose = true,
  clearOverlay = false,
  ...props
}) => {
  const sheetRef = useRef(null)
  const closeRef = useRef(null)
  const handlers = useSheetDrag(sheetRef, closeRef)

  return (
    <DialogPrimitive.Portal>
      <DialogOverlay data-clear={clearOverlay || undefined} />
      {/* Bottom sheet on phones, centered card from sm up. */}
      <div className="pointer-events-none fixed inset-0 z-50 flex items-end justify-center overflow-y-auto sm:items-center sm:p-4">
        <DialogPrimitive.Content
          ref={sheetRef}
          data-slot="dialog-content"
          onOpenAutoFocus={(e) => {
            // Close is first in the DOM (matches top-right); skip it and land on the
            // first real control so forms open ready to type.
            e.preventDefault()
            const root = sheetRef.current
            if (!root) return
            const next = [
              ...root.querySelectorAll(
                'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
              ),
            ].find((n) => n !== closeRef.current && n.offsetParent !== null)
            ;(next ?? root).focus({ preventScroll: true })
          }}
          className={cn(
            'pointer-events-auto relative w-full max-w-[28rem] rounded-t-sheet border border-border/40 bg-[var(--surface-raised)] p-6 pt-9 pb-[calc(1.5rem+env(safe-area-inset-bottom))] text-foreground shadow-float outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40 sm:my-auto sm:rounded-sheet sm:p-9',
            className
          )}
          {...props}
        >
          {/* Drag handle: phones only. */}
          <div
            aria-hidden="true"
            data-sheet-handle
            className="absolute inset-x-0 top-0 flex h-9 touch-none items-start justify-center pt-2.5 sm:hidden"
            {...handlers}
          >
            <span className="h-1.5 w-12 rounded-full bg-outline-variant" />
          </div>
          <DialogPrimitive.Close
            ref={closeRef}
            aria-label="Close"
            tabIndex={showClose ? 0 : -1}
            className={cn(
              'absolute top-4 right-4 cursor-pointer rounded-full bg-surface-container-high p-2 text-muted-foreground hover:bg-surface-container-highest hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none',
              !showClose && 'sr-only'
            )}
          >
            <IconX />
          </DialogPrimitive.Close>
          {children}
        </DialogPrimitive.Content>
      </div>
    </DialogPrimitive.Portal>
  )
}

// Shared modal header: accent icon badge + title + description.
const DialogHeader = ({ icon: Icon, title, description, hideDescription }) => (
  <div className="flex items-start gap-3 pr-8">
    {Icon && <IconTile icon={Icon} size="lg" />}
    <div className="min-w-0">
      <DialogTitle>{title}</DialogTitle>
      <DialogDescription className={hideDescription ? 'sr-only' : 'mt-0.5'}>
        {description}
      </DialogDescription>
    </div>
  </div>
)

export { Dialog, DialogHeader, DialogContent }
