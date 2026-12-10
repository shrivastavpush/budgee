import {
  IconDashboard,
  IconPayments,
  IconWallet,
  IconRepeat,
  IconTrip,
} from './icons'

export const NAV_ITEMS = [
  {
    id: '01',
    label: 'Dashboard',
    icon: IconDashboard,
    path: '/dashboard',
  },
  {
    id: '02',
    label: 'Expense',
    icon: IconPayments,
    path: '/expense',
  },
  {
    id: '03',
    label: 'Income',
    icon: IconWallet,
    path: '/income',
  },
  {
    id: '04',
    label: 'Recurring',
    icon: IconRepeat,
    path: '/recurring',
  },
  {
    id: '05',
    label: 'Trips & groups',
    icon: IconTrip,
    path: '/groups',
  },
]
