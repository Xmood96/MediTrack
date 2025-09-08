import { useEffect, useState, useMemo } from 'react'
import Sidebar from '../../components/common/Sidebar'
import BottomNav from '../../components/common/BottomNav'
import Header from '../../components/common/Header'
import DataTable from '../../components/common/DataTable'
import { watchReports } from '../../api/reportService'
import { getDevice } from '../../api/deviceService'
import { useAuthContext } from '../../context/AuthContext'
import { Check, Loader2 } from 'lucide-react'

export default function ReportsListPage() {
  const { profile } = useAuthContext()
  const departmentId = profile.departmentId || undefined
  const [items, setItems] = useState<any[]>([])
  const [status, setStatus] = useState<string>('')
  const [deviceNames, setDeviceNames] = useState<Record<string, string>>({})
  const [page, setPage] = useState(0)
  const pageSize = 10

  useEffect(() => {
    const unsub = watchReports(departmentId, setItems)
    return () => unsub()
  }, [departmentId])

  useEffect(() => {
    const ids = Array.from(new Set(items.map((i) => i.deviceId).filter(Boolean)))
    const missing = ids.filter((id) => !deviceNames[id])
    if (!missing.length) return
    let mounted = true
    Promise.all(missing.map((id) => getDevice(id).catch(() => null))).then((res) => {
      if (!mounted) return
      const map: Record<string, string> = {}
      missing.forEach((id, idx) => {
        const d = res[idx]
        map[id] = d ? d.name : id
      })
      setDeviceNames((prev) => ({ ...prev, ...map }))
    })
    return () => { mounted = false }
  }, [items])

  const filtered = useMemo(() => {
    return items.filter((r) => {
      if (status && r.status !== status) return false
      return true
    })
  }, [items, status])

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize))
  useEffect(() => { if (page >= pageCount) setPage(0) }, [pageCount])
  const paginated = filtered.slice(page * pageSize, page * pageSize + pageSize)

  const priorityColor = (p: string) => {
    if (p === 'high') return 'bg-red-100 text-red-700'
    if (p === 'medium') return 'bg-yellow-100 text-yellow-700'
    return 'bg-green-100 text-green-700'
  }
  const statusColor = (s: string) => {
    if (s === 'open') return 'bg-blue-100 text-blue-700'
    if (s === 'in_progress') return 'bg-orange-100 text-orange-700'
    if (s === 'resolved') return 'bg-green-100 text-green-700'
    return 'bg-gray-100 text-gray-700'
  }

  const renderStatus = (r: any) => {
    if (r.status === 'closed') return (
      <div className="flex items-center gap-2">
        <span className="inline-flex items-center px-2 py-1 rounded text-xs font-semibold bg-green-100 text-green-700"><Check size={14} /></span>
        <span className="text-sm text-gray-700">Closed</span>
      </div>
    )
    if (r.status === 'in_progress') return (
      <div className="flex items-center gap-2">
        <span className="inline-flex items-center px-2 py-1 rounded text-xs font-semibold bg-orange-100 text-orange-700"><Loader2 className="animate-spin" size={14} /></span>
        <span className="text-sm text-gray-700">In progress</span>
      </div>
    )
    return <span className="inline-flex items-center px-2 py-1 rounded text-xs font-semibold bg-blue-100 text-blue-700">Open</span>
  }

  return (
    <div className="flex">
      <Sidebar />
      <div className="flex-1 min-h-screen">
        <Header />
        <main className="p-4 md:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-semibold">My Reports</h1>
            <div className="flex items-center gap-4">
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
              <div className="text-sm text-muted">{filtered.length} results</div>
            </div>
          </div>

          <DataTable data={paginated} columns={[
            { key: 'subject', header: 'Subject', render: (r) => <div className="font-medium">{r.subject}</div> },
            { key: 'deviceId', header: 'Device', render: (r) => <div className="text-sm text-gray-700">{deviceNames[r.deviceId] || r.deviceId || '-'}</div> },
            { key: 'priority', header: 'Priority', render: (r) => <span className={`px-2 py-1 rounded text-xs font-semibold ${priorityColor(r.priority)}`}>{r.priority}</span> },
            { key: 'status', header: 'Status', render: (r) => renderStatus(r) },
            { key: 'createdAt', header: 'Created', render: (r) => (r.createdAt ? new Date(r.createdAt).toLocaleString() : '') },
          ]} />

          <div className="flex items-center justify-between mt-2">
            <div className="text-sm">Page {page + 1} of {pageCount}</div>
            <div className="btn-group">
              <button className="btn btn-sm" onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={page === 0}>Prev</button>
              <button className="btn btn-sm" onClick={() => setPage((p) => Math.min(pageCount - 1, p + 1))} disabled={page >= pageCount - 1}>Next</button>
            </div>
          </div>
        </main>
      </div>
      <BottomNav />
    </div>
  )
}
