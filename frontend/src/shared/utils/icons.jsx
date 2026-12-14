// Icons: Lucide (rounded 1.75px strokes, 24px grid). Names are kept from the earlier
// icon sets so call sites did not change. IconSpinner and IconGithub stay as raw paths
// (the spinner mirrors the launch screen in index.html; Lucide has no brand marks).
import {
  LayoutGrid as LDashboard,
  Banknote as LPayments,
  Wallet as LWallet,
  LogOut as LLogout,
  X as LX,
  Plus as LPlus,
  Download as LDownload,
  User as LUser,
  Upload as LUpload,
  Trash2 as LDelete,
  ArrowRight as LArrowRight,
  TrendingUp as LTrendingUp,
  TrendingDown as LTrendingDown,
  Sun as LLightMode,
  Moon as LDarkMode,
  Monitor as LComputer,
  Palette as LPalette,
  ChevronDown as LChevronDown,
  Eye as LEye,
  Repeat as LRepeat,
  Pause as LPause,
  Play as LPlay,
  Target as LGoal,
  Search as LSearch,
  TriangleAlert as LWarning,
  RefreshCw as LRefresh,
  WifiOff as LWifiOff,
  Smartphone as LSmartphone,
  ChevronLeft as LChevronLeft,
  ChevronRight as LChevronRight,
  Lock as LLock,
  Fingerprint as LFingerprint,
  Delete as LBackspace,
  Sparkles as LAutoAwesome,
  EyeOff as LEyeOff,
  Check as LCheck,
  CalendarDays as LCalendar,
  Luggage as LTrip,
  Tag as LSell,
  Merge as LMerge,
  Menu as LMenu,
  Pencil as LEdit,
  Settings as LSettings,
} from 'lucide-react'

const lucide = (Cmp) => {
  const Icon = ({ size = '1em', strokeWidth = 1.85, ...props }) => (
    <Cmp size={size} strokeWidth={strokeWidth} {...props} />
  )
  return Icon
}

const make = (viewBox, d) => {
  const Icon = ({ size = '1em', ...props }) => (
    <svg
      viewBox={viewBox}
      width={size}
      height={size}
      fill="currentColor"
      {...props}
    >
      <path d={d} />
    </svg>
  )
  return Icon
}

export const IconSpinner = make(
  '0 0 24 24',
  'M12 6v3l4-4-4-4v3c-4.42 0-8 3.58-8 8 0 1.57.46 3.03 1.24 4.26L6.7 14.8A5.9 5.9 0 0 1 6 12c0-3.31 2.69-6 6-6m6.76 1.74L17.3 9.2c.44.84.7 1.79.7 2.8 0 3.31-2.69 6-6 6v-3l-4 4 4 4v-3c4.42 0 8-3.58 8-8 0-1.57-.46-3.03-1.24-4.26'
)

export const IconGithub = make(
  '0 0 496 512',
  'M165.9 397.4c0 2-2.3 3.6-5.2 3.6-3.3.3-5.6-1.3-5.6-3.6 0-2 2.3-3.6 5.2-3.6 3-.3 5.6 1.3 5.6 3.6zm-31.1-4.5c-.7 2 1.3 4.3 4.3 4.9 2.6 1 5.6 0 6.2-2s-1.3-4.3-4.3-5.2c-2.6-.7-5.5.3-6.2 2.3zm44.2-1.7c-2.9.7-4.9 2.6-4.6 4.9.3 2 2.9 3.3 5.9 2.6 2.9-.7 4.9-2.6 4.6-4.6-.3-1.9-3-3.2-5.9-2.9zM244.8 8C106.1 8 0 113.3 0 252c0 110.9 69.8 205.8 169.5 239.2 12.8 2.3 17.3-5.6 17.3-12.1 0-6.2-.3-40.4-.3-61.4 0 0-70 15-84.7-29.8 0 0-11.4-29.1-27.8-36.6 0 0-22.9-15.7 1.6-15.4 0 0 24.9 2 38.6 25.8 21.9 38.6 58.6 27.5 72.9 20.9 2.3-16 8.8-27.1 16-33.7-55.9-6.2-112.3-14.3-112.3-110.5 0-27.5 7.6-41.3 23.6-58.9-2.6-6.5-11.1-33.3 2.6-67.9 20.9-6.5 69 27 69 27 20-5.6 41.5-8.5 62.8-8.5s42.8 2.9 62.8 8.5c0 0 48.1-33.6 69-27 13.7 34.7 5.2 61.4 2.6 67.9 16 17.7 25.8 31.5 25.8 58.9 0 96.5-58.9 104.2-114.8 110.5 9.2 7.9 17 22.9 17 46.4 0 33.7-.3 75.4-.3 83.6 0 6.5 4.6 14.4 17.3 12.1C428.2 457.8 496 362.9 496 252 496 113.3 383.5 8 244.8 8zM97.2 352.9c-1.3 1-1 3.3.7 5.2 1.6 1.6 3.9 2.3 5.2 1 1.3-1 1-3.3-.7-5.2-1.6-1.6-3.9-2.3-5.2-1zm-10.8-8.1c-.7 1.3.3 2.9 2.3 3.9 1.6 1 3.6.7 4.3-.7.7-1.3-.3-2.9-2.3-3.9-2-.6-3.6-.3-4.3.7zm32.4 35.6c-1.6 1.3-1 4.3 1.3 6.2 2.3 2.3 5.2 2.6 6.5 1 1.3-1.3.7-4.3-1.3-6.2-2.2-2.3-5.2-2.6-6.5-1zm-11.4-14.7c-1.6 1-1.6 3.6 0 5.9 1.6 2.3 4.3 3.3 5.6 2.3 1.6-1.3 1.6-3.9 0-6.2-1.4-2.3-4-3.3-5.6-2z'
)

export const IconDashboard = lucide(LDashboard)
export const IconPayments = lucide(LPayments)
export const IconWallet = lucide(LWallet)
export const IconLogout = lucide(LLogout)
export const IconX = lucide(LX)
export const IconPlus = lucide(LPlus)
export const IconDownload = lucide(LDownload)
export const IconUser = lucide(LUser)
export const IconUpload = lucide(LUpload)
export const IconDelete = lucide(LDelete)
export const IconArrowRight = lucide(LArrowRight)
export const IconTrendingUp = lucide(LTrendingUp)
export const IconTrendingDown = lucide(LTrendingDown)
export const IconLightMode = lucide(LLightMode)
export const IconDarkMode = lucide(LDarkMode)
export const IconComputer = lucide(LComputer)
export const IconPalette = lucide(LPalette)
export const IconChevronDown = lucide(LChevronDown)
export const IconEye = lucide(LEye)
export const IconRepeat = lucide(LRepeat)
export const IconPause = lucide(LPause)
export const IconPlay = lucide(LPlay)
export const IconGoal = lucide(LGoal)
export const IconSearch = lucide(LSearch)
export const IconWarning = lucide(LWarning)
export const IconRefresh = lucide(LRefresh)
export const IconWifiOff = lucide(LWifiOff)
export const IconSmartphone = lucide(LSmartphone)
export const IconChevronLeft = lucide(LChevronLeft)
export const IconChevronRight = lucide(LChevronRight)
export const IconLock = lucide(LLock)
export const IconFingerprint = lucide(LFingerprint)
export const IconBackspace = lucide(LBackspace)
export const IconAutoAwesome = lucide(LAutoAwesome)
export const IconEyeOff = lucide(LEyeOff)
export const IconCheck = lucide(LCheck)
export const IconCalendar = lucide(LCalendar)
export const IconTrip = lucide(LTrip)
export const IconSell = lucide(LSell)
export const IconMerge = lucide(LMerge)
export const IconMenu = lucide(LMenu)
export const IconEdit = lucide(LEdit)
export const IconSettings = lucide(LSettings)
