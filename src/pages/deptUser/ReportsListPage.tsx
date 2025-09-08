import { useEffect, useState, useMemo } from 'react'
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
  const [status, setStatus] = useState<string>('')

  useEffect(() => {
    const unsub = watchReports(departmentId, setItems)
    return () => unsub()
  }, [departmentId])

  const filtered = useMemo(() => {
    return items.filter((r) => {
      if (status && r.status !== status) return false
      return true
    })
  }, [items, status])

  return (
    <div className="flex">
      <Sidebar />
      <div className="flex-1 min-h-screen">
        <Header />
        <main className="p-4 md:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-semibold">My Reports</h1>
            <div className="flex items-center gap-2">
              <label className="label">
                <span className="label-text">Status</span>
                <select className="select select-bordered" value={status} onChange={(e) => setStatus(e.target.value)}>
                  <option value="">All</option>
                  <option value="open">Open</option>
                  <option value="in_progress">In progress</option>
                  <option value="resolved">Resolved</option>
                  <option value="closed">Closed</option>
                </select>
              </label>
            </div>
          </div>

          <DataTable data={filtered} columns={[
            { key: 'subject', header: 'Subject' },
            { key: 'priority', header: 'Priority' },
            { key: 'status', header: 'Status' },
            { key: 'createdAt', header: 'Created', render: (r) => (r.createdAt ? new Date(r.createdAt).toLocaleString() : '') },
            { key: 'id', header: 'Details', render: (r) => (
              <div>
                <div className="font-medium">{r.subject}</div>
                <div className="opacity-70 text-sm">Status: {r.status}</div>
              </div>
            ) },
          ]} />
        </main>
      </div>
      <BottomNav />
    </div>
  )
}
