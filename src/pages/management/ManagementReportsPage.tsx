import Sidebar from '../../components/common/Sidebar'
import BottomNav from '../../components/common/BottomNav'
import Header from '../../components/common/Header'
import Reports from '../../components/admin/Reports'

export default function ManagementReportsPage() {
  return (
    <div className="flex">
      <Sidebar />
      <div className="flex-1 min-h-screen">
        <Header />
        <main className="p-4 md:p-6 space-y-4">
          <h1 className="text-xl font-semibold">All Reports</h1>
          <Reports />
        </main>
      </div>
      <BottomNav />
    </div>
  )
}
