// Launch screen: plain black with the app logo, identical in every theme.
// Same markup as the `.boot` block in index.html, so React taking over doesn't flicker.
const BootScreen = () => (
  <div
    className="fixed inset-0 grid place-items-center bg-black"
    role="status"
    aria-label="Loading Budgee"
  >
    <img
      src="/favicon/android-chrome-192x192.png"
      alt=""
      width="96"
      height="96"
      className="size-24 rounded-[22%]"
    />
  </div>
)

export default BootScreen
