import { createContext, useContext } from 'react'

export const DeviceContext = createContext(null)

// { platform, layout, isPwa, isTouch, isMobileWeb, isDesktop }
//   platform  'pwa' | 'mobile' | 'desktop'
//             pwa      installed app (standalone window), any screen size
//             mobile   phone/tablet-sized browser tab or touch device
//             desktop  large screen with a mouse, in a browser tab
//   layout    'tabs' (bottom bar, < 768px) | 'rail' (768-1023px) | 'sidebar' (>= 1024px)
export const useDevice = () => {
  const ctx = useContext(DeviceContext)
  if (!ctx) throw new Error('useDevice must be used within a DeviceProvider')
  return ctx
}
