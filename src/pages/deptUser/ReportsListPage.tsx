import { useEffect, useState } from 'react'
import Sidebar from '../../components/common/Sidebar'
import BottomNav from '../../components/common/BottomNav'
import Header from '../../components/common/Header'
import DataTable from '../../components/common/DataTable'
import { watchReports } from '../../api/reportService'
import { useAuthContext } from '../../context/AuthContext'

export default function ReportsListPage() {
  const { profile } = useAuthContext()
  const departmentId = profile.departmentId || undefined
  const [items, setItems] = useState<any[]>([])

  useEffect(() => {
    const unsub = watchReports(departmentId, setItems)
    return () => unsub()
  }, [departmentId])

  return (
    <div className="flex">
      <Sidebar />
      <div className="flex-1 min-h-screen">
        <Header />
        <main className="p-4 md:p-6 space-y-4">
          <h1 className="text-xl font-semibold">My Reports</h1>
          <DataTable data={items} columns={[
            { key: 'subject', header: 'Subject' },
            { key: 'priority', header: 'Priority' },
            { key: 'status', header: 'Status' },
            { key: 'createdAt', header: 'Created', render: (r) => (r.createdAt ? new Date(r.createdAt).toLocaleString() : '') },
            { key: 'id', header: 'Details', render: (r) => (
              <div>
                <div className="font-medium">{r.subject}</div>
                <div className="opacity-70 text-sm">Status: {r.status} • Dept: {r.departmentId}</div>
              </div>
            ) },
          ]} />
        </main>
      </div>
      <BottomNav />
    </div>
  )
}
