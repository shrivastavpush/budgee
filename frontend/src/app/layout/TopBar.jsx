import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { cn } from '@/shared/lib/utils'
import { haptic } from '@/shared/utils/haptics'
import Logo from '@/shared/assets/Budgee.webp'
import PrivacyToggle from '@/shared/privacy/PrivacyToggle'
import ThemeControls from '@/features/theme/components/ThemeControls'
import { useDevice } from '@/app/device/DeviceContext.js'
import { ProfileMenu } from './ProfileMenu'
import { TITLES } from './navItems'

// Top bar. Sidebar layout (desktop): just the page name and the quick settings, since
// the logo lives in the sidebar. Tabs layout (phones, installed app): logo + page name.
const TopBar = () => {
  const { layout, isPwa } = useDevice()
  const { pathname } = useLocation()
  const title = TITLES[pathname]
  // Material top app bar: flat at the top of the page, tonal + raised once content scrolls under it.
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header
      style={{ viewTransitionName: 'topbar' }}
      // Tap the empty part of the bar to jump to the top, like a native app.
      onClick={(e) => {
        if (e.target !== e.currentTarget && e.target.tagName !== 'DIV') return
        if (window.scrollY < 40) return
        haptic('tick')
        window.scrollTo({ top: 0, behavior: 'smooth' })
      }}
      className={cn(
        'sticky top-0 z-30 border-b pt-[env(safe-area-inset-top)] transition-[background-color,box-shadow,border-color] duration-200 lg:backdrop-blur-md',
        scrolled
          ? 'border-transparent bg-[color-mix(in_srgb,var(--accent)_7%,var(--page-bg))]/95 shadow-card'
          : 'border-border bg-background/95 lg:bg-background/85'
      )}
    >
      <div
        className={
          layout === 'sidebar'
            ? 'mx-auto flex h-16 max-w-[84rem] items-center gap-3 px-8 xl:px-10'
            : layout === 'rail'
              ? 'flex h-14 items-center gap-3 px-6'
              : 'flex h-14 items-center gap-3 px-4'
        }
      >
        {layout === 'tabs' ? (
          // Not a link: the Home tab already goes to the dashboard.
          <div className="flex min-h-11 items-center gap-2">
            <img src={Logo} alt="" className="size-7 object-contain" />
            {/* The installed app has no browser title, so it names the page here. */}
            <span className="font-semibold tracking-tight">
              {isPwa && title ? title : 'Budgee'}
            </span>
          </div>
        ) : (
          <span className="text-sm font-medium text-muted-foreground">
            {title}
          </span>
        )}

        <div className="ml-auto flex items-center gap-2">
          <PrivacyToggle />
          <ThemeControls compact />
          <ProfileMenu />
        </div>
      </div>
    </header>
  )
}

export default TopBar
