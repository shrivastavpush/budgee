import { Toaster as Sonner } from 'sonner'

// Keeps toasts clear of notches, the Dynamic Island, camera cut-outs, rounded corners
// and the home indicator, in portrait and landscape (needs viewport-fit=cover, set in
// index.html). Each edge is the larger of a comfortable gap and the device's safe area.
const edge = (side, gap) => `max(${gap}px, env(safe-area-inset-${side}, 0px))`
const top = 'calc(env(safe-area-inset-top, 0px) + 10px)'

// shadcn-style Sonner wrapper. Colours come from the --toast-* tokens in
// index.css: the toast is the inverse of the page theme (dark toast on a light
// page and vice versa) while its icon and action follow the chosen accent.
const Toaster = (props) => (
  <Sonner
    position="top-center"
    // < 600px wide
    mobileOffset={{ top, left: edge('left', 12), right: edge('right', 12) }}
    // Larger screens and landscape phones (which can still have a side notch).
    offset={{ top, left: edge('left', 16), right: edge('right', 16) }}
    gap={10}
    visibleToasts={3}
    className="toaster"
    toastOptions={{ classNames: { toast: 'budgee-toast' } }}
    {...props}
  />
)

export { Toaster }
