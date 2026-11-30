import { Dialog as DialogPrimitive } from 'radix-ui'
import { LuX } from '@/shared/utils/icons'
import { cn } from '@/shared/lib/utils'

const Dialog = (props) => <DialogPrimitive.Root data-slot="dialog" {...props} />
const DialogTrigger = (props) => <DialogPrimitive.Trigger {...props} />
const DialogClose = (props) => <DialogPrimitive.Close {...props} />
const DialogTitle = ({ className, ...props }) => (
  <DialogPrimitive.Title
    className={cn('text-2xl font-bold tracking-tight', className)}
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
    className={cn('fixed inset-0 z-50 bg-black/50 backdrop-blur-sm', className)}
    {...props}
  />
)

// Content is centered with flex (not transforms) so GSAP can animate its transform freely.
const DialogContent = ({
  className,
  children,
  showClose = true,
  overlayRef,
  contentRef,
  ...props
}) => (
  <DialogPrimitive.Portal>
    <DialogOverlay ref={overlayRef} />
    {/* Bottom sheet on phones, centered card from sm up. */}
    <div className="pointer-events-none fixed inset-0 z-50 flex items-end justify-center overflow-y-auto sm:items-center sm:p-4">
      <DialogPrimitive.Content
        ref={contentRef}
        data-slot="dialog-content"
        className={cn(
          'pointer-events-auto relative w-full max-w-[440px] rounded-t-3xl border border-border bg-card p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] text-foreground shadow-2xl outline-none sm:my-auto sm:rounded-3xl sm:p-8',
          className
        )}
        {...props}
      >
        {children}
        {showClose && (
          <DialogPrimitive.Close
            aria-label="Close"
            className="absolute top-4 right-4 cursor-pointer rounded-full p-2 text-muted-foreground transition hover:bg-muted hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <LuX />
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Content>
    </div>
  </DialogPrimitive.Portal>
)

export {
  Dialog,
  DialogTrigger,
  DialogClose,
  DialogContent,
  DialogTitle,
  DialogDescription,
}
