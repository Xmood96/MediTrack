import { useEffect, useMemo, useState } from 'react'
import { watchReports } from '../../api/reportService'
import DataTable from '../common/DataTable'
import { Search } from 'lucide-react'

export default function Reports() {
  const [rows, setRows] = useState<any[]>([])
  const [q, setQ] = useState('')
  useEffect(() => {
    const unsub = watchReports(undefined, setRows)
    return () => unsub()
  }, [])

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase()
    if (!s) return rows
    return rows.filter((r) => [r.subject, r.priority, r.status, r.departmentId].some((v: string) => (v || '').toLowerCase().includes(s)))
  }, [rows, q])

  return (
    <div className="card bg-base-100 shadow">
      <div className="card-body">
        <div className="flex items-center justify-between">
          <h3 className="card-title">Reports</h3>
          <label className="input input-bordered flex items-center gap-2 max-w-xs">
            <Search size={16} />
            <input className="grow" placeholder="Search reports" value={q} onChange={(e) => setQ(e.target.value)} />
          </label>
        </div>
        <DataTable data={filtered} columns={[
          { key: 'subject', header: 'Subject' },
          { key: 'priority', header: 'Priority' },
          { key: 'status', header: 'Status' },
          { key: 'departmentId', header: 'Department' },
        ]} />
      </div>
    </div>
  )
}
