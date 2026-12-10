import { IconDashboard, IconPayments, IconRepeat, IconTrip } from './icons'

export const NAV_ITEMS = [
  { id: '01', label: 'Dashboard', icon: IconDashboard, path: '/dashboard' },
  {
    id: '02',
    label: 'Transactions',
    icon: IconPayments,
    path: '/transactions',
  },
  { id: '03', label: 'Trips', icon: IconTrip, path: '/groups' },
  { id: '04', label: 'Recurring', icon: IconRepeat, path: '/recurring' },
]
