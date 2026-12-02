import { useEffect, useMemo, useState } from 'react'
import { DeviceContext } from './DeviceContext'

const SIDEBAR_MIN = 1024
const RAIL_MIN = 768

const queries = {
  standalone: '(display-mode: standalone)',
  coarse: '(pointer: coarse)',
  wide: `(min-width: ${SIDEBAR_MIN}px)`,
  rail: `(min-width: ${RAIL_MIN}px)`,
}

const read = () => ({
  standalone:
    window.matchMedia(queries.standalone).matches ||
    window.navigator.standalone === true,
  coarse: window.matchMedia(queries.coarse).matches,
  wide: window.matchMedia(queries.wide).matches,
  rail: window.matchMedia(queries.rail).matches,
})

// One place that decides "what kind of device is this", so layout and behaviour
// branches read `useDevice()` instead of scattering matchMedia calls. Also mirrors
// the values onto <html data-platform data-layout> for CSS.
export const DeviceProvider = ({ children }) => {
  const [m, setM] = useState(read)

  useEffect(() => {
    const lists = Object.values(queries).map((q) => window.matchMedia(q))
    const update = () => setM(read())
    lists.forEach((l) => l.addEventListener('change', update))
    return () => lists.forEach((l) => l.removeEventListener('change', update))
  }, [])

  const value = useMemo(() => {
    const layout = m.wide ? 'sidebar' : m.rail ? 'rail' : 'tabs'
    const platform = m.standalone
      ? 'pwa'
      : m.coarse || !m.wide
        ? 'mobile'
        : 'desktop'
    return {
      platform,
      layout,
      isPwa: platform === 'pwa',
      isMobileWeb: platform === 'mobile',
      isDesktop: platform === 'desktop',
      isTouch: m.coarse,
    }
  }, [m])

  useEffect(() => {
    document.documentElement.dataset.platform = value.platform
    document.documentElement.dataset.layout = value.layout
  }, [value])

  return (
    <DeviceContext.Provider value={value}>{children}</DeviceContext.Provider>
  )
}
