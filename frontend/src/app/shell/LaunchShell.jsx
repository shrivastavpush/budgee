import { useDevice } from '../device/DeviceContext'
import PageSkeleton from '../layout/PageSkeleton'
import Rail from '../layout/Rail'
import Sidebar from '../layout/Sidebar'
import TabBar from '../layout/TabBar'
import TopBar from '../layout/TopBar'
import { contentPad, mainClass } from './shellLayout'

// What opening the app looks like while the session is restored and the page code
// loads: the real navigation and top bar plus the page's skeleton, laid out exactly
// like the loaded app. Replaces a full-screen splash, so the screen builds up in
// place instead of changing from a splash to a different layout.
const LaunchShell = () => {
  const { layout } = useDevice()
  return (
    <div
      className="min-h-dvh bg-background text-foreground"
      aria-busy="true"
      aria-label="Loading Budgee"
    >
      {layout === 'sidebar' && <Sidebar />}
      {layout === 'rail' && <Rail />}
      <div className={contentPad(layout)}>
        <TopBar />
        <main className={mainClass(layout)}>
          <PageSkeleton />
        </main>
      </div>
      {layout !== 'sidebar' && layout !== 'rail' && <TabBar />}
    </div>
  )
}

export default LaunchShell
