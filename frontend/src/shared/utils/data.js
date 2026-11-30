import {
  LuLayoutDashboard,
  LuHandCoins,
  LuWalletMinimal,
  LuRepeat,
} from './icons'

export const NAV_ITEMS = [
  {
    id: '01',
    label: 'Dashboard',
    icon: LuLayoutDashboard,
    path: '/dashboard',
  },
  {
    id: '02',
    label: 'Expense',
    icon: LuHandCoins,
    path: '/expense',
  },
  {
    id: '03',
    label: 'Income',
    icon: LuWalletMinimal,
    path: '/income',
  },
  {
    id: '04',
    label: 'Recurring',
    icon: LuRepeat,
    path: '/recurring',
  },
]
