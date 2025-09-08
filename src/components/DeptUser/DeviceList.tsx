import { useEffect, useMemo, useState } from 'react'
import { listDevices, watchDevices } from '../../api/deviceService'
import DataTable from '../common/DataTable'
import type { Device } from '../../Types'
import { Search } from 'lucide-react'

export default function DeviceList({ departmentId }: { departmentId?: string }) {
  const [data, setData] = useState<Device[]>([])
  const [status, setStatus] = useState<Device['status'] | ''>('')
  const [q, setQ] = useState('')

  useEffect(() => {
    const unsub = watchDevices({ departmentId, status: status || undefined }, setData)
    return () => unsub()
  }, [departmentId, status])

  const soonExpiring = useMemo(() => {
    const now = new Date()
    const in3days = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000)
    return new Set(
      data.filter((d) => d.warrantyEnd && d.warrantyEnd <= in3days).map((d) => d.id)
    )
  }, [data])

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase()
    if (!s) return data
    return data.filter((d) => [d.name, d.deviceCode, d.location, d.vendor, d.model].some((v) => (v || '').toLowerCase().includes(s)))
  }, [data, q])

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row gap-2 md:items-end">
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
      </div>

      <DataTable data={filtered} columns={[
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
    </div>
  )
}
