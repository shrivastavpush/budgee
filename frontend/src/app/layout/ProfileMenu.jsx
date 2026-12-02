import { lazy, Suspense, useContext, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { notify } from '@/shared/utils/notify'
import {
  IconLock,
  IconLogout,
  IconSmartphone,
  IconSell,
  IconSettings,
  IconVibration,
} from '@/shared/utils/icons'
import {
  haptic,
  isHapticsEnabled,
  setHapticsEnabled,
} from '@/shared/utils/haptics'
import { UserContext } from '@/features/auth/context/UserContextValue'
import { useLogout } from '@/features/auth/hooks/useLogout'
import CharAvatar from '@/shared/ui/cards/CharAvatar'
import { usePwaInstall } from '@/shared/pwa/usePwaInstall'
import { useLock } from '@/features/lock/LockContext'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/ui/primitives/dropdown-menu'
import { useDevice } from '../device/DeviceContext'

// Loaded only when opened (it carries the PIN pad and the biometric code).
const LockSettings = lazy(() => import('@/features/lock/LockSettings'))

// Profile menu. Items depend on the device: "Install app" only outside the installed
// app, "Haptics" only on touch screens.
export const ProfileMenu = () => {
  const { user } = useContext(UserContext)
  const navigate = useNavigate()
  const { canInstall, showIosHint, install } = usePwaInstall()
  const [haptics, setHaptics] = useState(isHapticsEnabled)
  const [lockOpen, setLockOpen] = useState(false)
  const lock = useLock()
  const { isPwa, isTouch } = useDevice()

  const handleInstall = async () => {
    if (canInstall) {
      await install()
    } else {
      notify.neutral("In Safari, tap Share, then 'Add to Home Screen'.", {
        duration: 6000,
      })
    }
  }

  const handleLogout = useLogout()

  // Reserve the avatar's space so the header doesn't shift when the user loads.
  if (!user) return <div className="size-9 shrink-0" aria-hidden="true" />

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            className="relative flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full outline-none after:absolute after:-inset-1.5 after:content-[''] focus-visible:ring-[3px] focus-visible:ring-ring/40"
          >
            {user.profileImageUrl ? (
              <img
                src={user.profileImageUrl}
                alt=""
                className="size-9 rounded-full object-cover"
              />
            ) : (
              <CharAvatar
                fullName={user.fullName || ''}
                width="size-9"
                height="size-9"
                style="text-xs font-bold"
              />
            )}
            <span className="sr-only">Open profile menu</span>
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel>
            <p className="truncate text-sm font-semibold">{user.fullName}</p>
            <p className="truncate text-xs font-normal text-muted-foreground">
              {user.email}
            </p>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          {/* Already installed: nothing to install. */}
          {!isPwa && (canInstall || showIosHint) && (
            <DropdownMenuItem onSelect={handleInstall}>
              <IconSmartphone aria-hidden="true" /> Install app
            </DropdownMenuItem>
          )}
          <DropdownMenuItem onSelect={() => navigate('/categories')}>
            <IconSell aria-hidden="true" /> Categories
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => navigate('/settings')}>
            <IconSettings aria-hidden="true" /> Settings
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setLockOpen(true)}>
            <IconLock aria-hidden="true" /> App lock:{' '}
            {lock.enabled ? 'On' : 'Off'}
          </DropdownMenuItem>
          {isTouch && (
            <DropdownMenuItem
              onSelect={(e) => {
                e.preventDefault() // keep the menu open so the change is visible
                const next = !haptics
                setHapticsEnabled(next)
                setHaptics(next)
                if (next) haptic('success')
              }}
            >
              <IconVibration aria-hidden="true" /> Haptics:{' '}
              {haptics ? 'On' : 'Off'}
            </DropdownMenuItem>
          )}
          <DropdownMenuItem onSelect={handleLogout}>
            <IconLogout aria-hidden="true" /> Log out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {lockOpen && (
        <Suspense fallback={null}>
          <LockSettings open onClose={() => setLockOpen(false)} />
        </Suspense>
      )}
    </>
  )
}
