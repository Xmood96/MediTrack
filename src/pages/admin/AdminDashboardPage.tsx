import Sidebar from '../../components/common/Sidebar'
import BottomNav from '../../components/common/BottomNav'
import Dashboard from '../../components/admin/Dashboard'

export default function AdminDashboardPage() {
  return (
    <div className="flex">
      <Sidebar />
      <main className="flex-1 p-4 md:p-6 space-y-4">
        <Dashboard />
      </main>
      <BottomNav />
    </div>
  )
}
