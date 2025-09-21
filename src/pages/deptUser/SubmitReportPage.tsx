import Sidebar from '../../components/common/Sidebar'
import BottomNav from '../../components/common/BottomNav'
import ReportForm from '../../components/DeptUser/ReportForm'
import { useAuthContext } from '../../context/AuthContext'

import Header from '../../components/common/Header'

export default function SubmitReportPage() {
  const { user, profile } = useAuthContext()
  const departmentId = profile.departmentId || ''
  return (
    <div className="flex">
      <Sidebar />
      <div className="flex-1 min-h-screen">
        <Header />
        <main className="p-4 md:p-6 space-y-4">
          <h1 className="text-xl font-semibold">Submit Report</h1>
          {user && <ReportForm departmentId={departmentId} raisedBy={user.uid} onSubmitted={() => {}} />}
        </main>
      </div>
      <BottomNav />
    </div>
  )
}
