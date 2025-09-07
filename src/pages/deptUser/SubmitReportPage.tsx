import Sidebar from '../../components/common/Sidebar'
import BottomNav from '../../components/common/BottomNav'
import ReportForm from '../../components/DeptUser/ReportForm'
import { useAuthContext } from '../../context/AuthContext'

export default function SubmitReportPage() {
  const { user } = useAuthContext()
  // In a real app, departmentId comes from user profile
  const departmentId = ''
  return (
    <div className="flex">
      <Sidebar />
      <main className="flex-1 p-4 md:p-6 space-y-4">
        <h1 className="text-xl font-semibold">Submit Report</h1>
        {user && <ReportForm departmentId={departmentId} raisedBy={user.uid} onSubmitted={() => {}} />}
      </main>
      <BottomNav />
    </div>
  )
}
