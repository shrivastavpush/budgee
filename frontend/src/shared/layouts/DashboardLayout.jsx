import AppShell from './AppShell'

// Kept as a thin alias so pages can keep importing the layout by its old name.
const DashboardLayout = ({ activeMenu, children }) => (
  <AppShell title={activeMenu}>{children}</AppShell>
)

export default DashboardLayout
