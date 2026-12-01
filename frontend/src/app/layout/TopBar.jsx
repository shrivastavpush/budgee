import { Link, useLocation } from 'react-router-dom'
import { haptic } from '@/shared/utils/haptics'
import Logo from '@/shared/assets/Budgee.png'
import PrivacyToggle from '@/shared/privacy/PrivacyToggle'
import ThemeControls from '@/features/theme/components/ThemeControls'
import { useDevice } from '../device/DeviceContext'
import { useTabNavigation } from '../shell/useTabNavigation'
import { ProfileMenu } from './ProfileMenu'
import { TITLES } from './navItems'

// Top bar. Sidebar layout (desktop): just the page name and the quick settings, since
// the logo lives in the sidebar. Tabs layout (phones, installed app): logo + page name.
const TopBar = () => {
  const { layout, isPwa } = useDevice()
  const { pathname } = useLocation()
  const tabClick = useTabNavigation()
  const title = TITLES[pathname]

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
      className="sticky top-0 z-30 border-b border-border bg-background/95 pt-[env(safe-area-inset-top)] lg:bg-background/85 lg:backdrop-blur-md"
    >
      <div
        className={
          layout === 'sidebar'
            ? 'mx-auto flex h-16 max-w-[84rem] items-center gap-3 px-8 xl:px-10'
            : 'flex h-14 items-center gap-3 px-4'
        }
      >
        {layout === 'tabs' ? (
          <Link
            to="/dashboard"
            onClick={tabClick('/dashboard')}
            className="flex min-h-11 items-center gap-2 outline-none"
          >
            <img src={Logo} alt="" className="size-7 object-contain" />
            {/* The installed app has no browser title, so it names the page here. */}
            <span className="font-semibold tracking-tight">
              {isPwa && title ? title : 'Budgee'}
            </span>
          </Link>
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
