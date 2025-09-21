import Sidebar from '../../components/common/Sidebar'
import BottomNav from '../../components/common/BottomNav'
import DeviceList from '../../components/DeptUser/DeviceList'
import { useAuthContext } from '../../context/AuthContext'

import Header from '../../components/common/Header'

export default function DepartmentDeviceListPage() {
  const { profile } = useAuthContext()
  const departmentId = profile.departmentId || ''
  return (
    <div className="flex">
      <Sidebar />
      <div className="flex-1 min-h-screen">
        <Header />
        <main className="p-4 md:p-6 space-y-4">
          <h1 className="text-xl font-semibold">Devices</h1>
          <DeviceList departmentId={departmentId || undefined} />
        </main>
      </div>
      <BottomNav />
    </div>
  )
}
