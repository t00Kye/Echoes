import { Outlet } from 'react-router-dom'
import { BottomTabs } from '../components/BottomTabs'
import { MobileShell } from '../components/MobileShell'

export function TabLayout() {
  return (
    <MobileShell className="pb-0">
      <main className="flex min-h-0 flex-1 flex-col overflow-y-auto pb-[calc(6rem+env(safe-area-inset-bottom,0px))]">
        <Outlet />
      </main>
      <BottomTabs />
    </MobileShell>
  )
}
