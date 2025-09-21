import { useEffect, useMemo, useState } from 'react'
import { watchDevices } from '../../api/deviceService'
import { listDepartments } from '../../api/departmentService'
import DataTable from '../common/DataTable'
import type { Device, Department } from '../../Types'
import { Search } from 'lucide-react'
import { useAuthContext } from '../../context/AuthContext'

export default function DeviceList({ departmentId }: { departmentId?: string }) {
  const { profile } = useAuthContext()
  const isMgmt = profile.role === 'mgmt'
  const [data, setData] = useState<Device[]>([])
  const [status, setStatus] = useState<Device['status'] | ''>('')
  const [q, setQ] = useState('')
  const [selectedDept, setSelectedDept] = useState<string | ''>(departmentId || '')
  const [hiddenDeptIds, setHiddenDeptIds] = useState<Set<string>>(new Set())
  const [deptMap, setDeptMap] = useState<Record<string, Department>>({})

  useEffect(() => {
    const dept = selectedDept || undefined
    const unsub = watchDevices({ departmentId: dept, status: status || undefined }, setData)
    return () => unsub()
  }, [selectedDept, status])

  useEffect(() => {
    let mounted = true
    listDepartments().then((ds: Department[]) => {
      if (!mounted) return
      setHiddenDeptIds(new Set(ds.filter(d => d.hidden === true).map(d => d.id)))
      const m: Record<string, Department> = {}
      ds.forEach((d) => { m[d.id] = d })
      setDeptMap(m)
    })
    return () => { mounted = false }
  }, [])

  const soonExpiring = useMemo(() => {
    const now = new Date()
    const in3days = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000)
    return new Set(
      data.filter((d) => d.warrantyEnd && d.warrantyEnd <= in3days).map((d) => d.id)
    )
  }, [data])

  const visible = useMemo(() => data.filter((d) => {
    if (hiddenDeptIds.has(d.departmentId)) return false
    if (selectedDept && d.departmentId !== selectedDept) return false
    return true
  }), [data, hiddenDeptIds, selectedDept])

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase()
    if (!s) return visible
    return visible.filter((d) => [d.name, d.deviceCode, d.location, d.vendor, d.model].some((v) => (v || '').toLowerCase().includes(s)))
  }, [visible, q])

  const [page, setPage] = useState(0)
  const pageSize = 10
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize))
  const pageRows = filtered.slice(page * pageSize, page * pageSize + pageSize)

  useEffect(() => { if (page >= pageCount) setPage(0) }, [pageCount])

  function formatDate(v: any) {
    if (!v) return ''
    const d = (v instanceof Date) ? v : (typeof v === 'object' && v && typeof v.toDate === 'function' ? v.toDate() : new Date(v))
    if (!d || Number.isNaN(d.getTime())) return ''
    const y = d.getFullYear()
    const m = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    return `${y}/${m}/${day}`
  }

  const exportList = () => {
    const rows = filtered
    const headCols = isMgmt ? ['Name','Code','Department','PPM','Next PPM','Vendor','Model','Status'] : ['Name','Code','Status']
    const htmlRows = rows.map((d) => {
      if (isMgmt) {
        return `<tr><td>${d.name}</td><td>${d.deviceCode||''}</td><td>${deptMap[d.departmentId]?.code||deptMap[d.departmentId]?.name||d.departmentId}</td><td>${d.ppm?formatDate(d.ppm):''}</td><td>${d.nextPpm?formatDate(d.nextPpm):''}</td><td>${d.vendor||''}</td><td>${d.model||''}</td><td>${d.status||''}</td></tr>`
      }
      return `<tr><td>${d.name}</td><td>${d.deviceCode||''}</td><td>${d.status||''}</td></tr>`
    }).join('')
    const deptName = selectedDept ? (deptMap[selectedDept]?.code ? `${deptMap[selectedDept].code} — ${deptMap[selectedDept].name}` : deptMap[selectedDept]?.name) : 'All departments'
    const title = `Devices${selectedDept ? ' — ' + (deptName || selectedDept) : ''}`
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>${title}</title><style>body{font-family:Arial,Helvetica,sans-serif;padding:20px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #ddd;padding:8px;text-align:left}th{background:#f7f7f7}</style></head><body><h1>${title}</h1><table><thead><tr>${headCols.map(c=>`<th>${c}</th>`).join('')}</tr></thead><tbody>${htmlRows}</tbody></table></body></html>`
    const w = window.open('', '_blank')
    if (!w) return
    w.document.write(html)
    w.document.close()
    w.print()
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row gap-2 md:items-end">
        <label className="form-control max-w-xs">
          <span className="label-text">Department</span>
          <select className="select select-bordered" value={selectedDept} onChange={(e) => setSelectedDept(e.target.value)}>
            <option value="">All departments</option>
            {Object.values(deptMap).filter(d=>d.hidden!==true).map((d) => (
              <option key={d.id} value={d.id}>{d.code ? `${d.code} — ${d.name}` : d.name}</option>
            ))}
          </select>
        </label>

        <label className="form-control max-w-xs">
          <span className="label-text">Status</span>
          <select className="select select-bordered" value={status} onChange={(e) => setStatus(e.target.value as any)}>
            <option value="">All</option>
            <option value="active">Active</option>
            <option value="out_of_service">Out of service</option>
            <option value="retired">Retired</option>
          </select>
        </label>

        <label className="input input-bordered flex items-center gap-2 max-w-md">
          <Search size={16} />
          <input className="grow" placeholder="Search devices" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <div className="ml-auto flex items-center gap-2">
          <button className="btn btn-sm" onClick={exportList}>Export PDF</button>
        </div>
      </div>

      <DataTable data={pageRows} columns={isMgmt ? [
        { key: 'name', header: 'Name', render: (r) => (
          <div>
            <div className="font-medium">{r.name}</div>
            {soonExpiring.has(r.id) && <div className="badge badge-warning badge-sm mt-1">Warranty expiring</div>}
          </div>
        ) },
        { key: 'departmentId', header: 'Department', render: (r) => (deptMap[r.departmentId]?.code || deptMap[r.departmentId]?.name || r.departmentId) },
        { key: 'ppm', header: 'PPM', render: (r) => (r.ppm ? formatDate(r.ppm) : '-') },
        { key: 'nextPpm', header: 'Next PPM', render: (r) => (r.nextPpm ? formatDate(r.nextPpm) : '-') },
        { key: 'vendor', header: 'Vendor' },
        { key: 'model', header: 'Model' },
        { key: 'status', header: 'Status', render: (r) => (
          <span className={`badge ${r.status === 'active' ? 'badge-success' : r.status === 'out_of_service' ? 'badge-warning' : 'badge-ghost'}`}>{r.status}</span>
        ) },
      ] : [
        { key: 'name', header: 'Name', render: (r) => (
          <div>
            <div className="font-medium">{r.name}</div>
            {soonExpiring.has(r.id) && <div className="badge badge-warning badge-sm mt-1">Warranty expiring</div>}
          </div>
        ) },
        { key: 'deviceCode', header: 'Code' },
        { key: 'status', header: 'Status', render: (r) => (
          <span className={`badge ${r.status === 'active' ? 'badge-success' : r.status === 'out_of_service' ? 'badge-warning' : 'badge-ghost'}`}>{r.status}</span>
        ) },
      ]} />

      <div className="flex items-center justify-between mt-2">
        <div className="text-sm">Page {page + 1} of {pageCount}</div>
        <div className="btn-group">
          <button className="btn btn-sm" onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={page === 0}>Prev</button>
          <button className="btn btn-sm" onClick={() => setPage((p) => Math.min(pageCount - 1, p + 1))} disabled={page >= pageCount - 1}>Next</button>
        </div>
      </div>
    </div>
  )
}
