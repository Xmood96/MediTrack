import Sidebar from '../../components/common/Sidebar'
import BottomNav from '../../components/common/BottomNav'
import Dashboard from '../../components/admin/Dashboard'
import Header from '../../components/common/Header'

export default function AdminDashboardPage() {
  return (
    <div className="flex">
      <Sidebar />
      <div className="flex-1 min-h-screen">
        <Header />
        <main className="p-4 md:p-6 space-y-4">
          <Dashboard />
        </main>
      </div>
      <BottomNav />
    </div>
  )
}
