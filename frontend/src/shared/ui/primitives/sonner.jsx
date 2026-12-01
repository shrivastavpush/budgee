import { Toaster as Sonner } from 'sonner'

// shadcn-style Sonner wrapper. Colours come from the --toast-* tokens in
// index.css: the toast is the inverse of the page theme (dark toast on a light
// page and vice versa) while its icon and action follow the chosen accent.
const Toaster = (props) => (
  <Sonner
    position="top-center"
    mobileOffset={{
      top: 'calc(env(safe-area-inset-top) + 8px)',
      left: 12,
      right: 12,
    }}
    offset={{ top: 16 }}
    gap={10}
    visibleToasts={3}
    className="toaster"
    toastOptions={{ classNames: { toast: 'budgee-toast' } }}
    {...props}
  />
)

export { Toaster }
