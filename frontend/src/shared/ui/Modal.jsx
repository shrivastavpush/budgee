import {
  Dialog,
  DialogContent,
  DialogHeader,
} from '@/shared/ui/primitives/dialog'

// App-level wrapper over the shadcn Dialog (focus trap, Esc, aria handled by Radix).
// Same header as every other dialog: icon badge, title, description.
const Modal = ({ isOpen, onClose, title, description, icon, children }) => (
  <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
    <DialogContent className="max-h-[92vh] max-w-[460px] overflow-y-auto">
      <DialogHeader
        icon={icon}
        title={title}
        description={description || title}
        hideDescription={!description}
      />
      <div className="mt-5">{children}</div>
    </DialogContent>
  </Dialog>
)

export default Modal
