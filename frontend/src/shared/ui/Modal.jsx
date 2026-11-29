import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/shared/ui/primitives/dialog'

// App-level wrapper over the shadcn Dialog (focus trap, Esc, aria handled by Radix).
const Modal = ({ isOpen, onClose, title, description, children }) => (
  <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
    <DialogContent className="max-w-[480px]">
      <DialogTitle className="pr-8 text-lg">{title}</DialogTitle>
      <DialogDescription className={description ? 'mt-1' : 'sr-only'}>
        {description || title}
      </DialogDescription>
      <div className="mt-5">{children}</div>
    </DialogContent>
  </Dialog>
)

export default Modal
