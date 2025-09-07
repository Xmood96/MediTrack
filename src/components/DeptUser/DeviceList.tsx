import { useEffect, useMemo, useState } from 'react'
import { listDevices } from '../../api/deviceService'
import DataTable from '../common/DataTable'
import type { Device } from '../../Types'

export default function DeviceList({ departmentId }: { departmentId?: string }) {
  const [data, setData] = useState<Device[]>([])
  const [status, setStatus] = useState<Device['status'] | ''>('')

  useEffect(() => {
    listDevices({ departmentId, status: status || undefined }).then(setData)
  }, [departmentId, status])

  const soonExpiring = useMemo(() => {
    const now = new Date()
    const in3days = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000)
    return new Set(
      data.filter((d) => d.warrantyEnd && d.warrantyEnd <= in3days).map((d) => d.id)
    )
  }, [data])

  return (
    <div className="space-y-4">
      <div className="flex gap-2 items-end">
        <label className="form-control max-w-xs">
          <span className="label-text">Status</span>
          <select className="select select-bordered" value={status} onChange={(e) => setStatus(e.target.value as any)}>
            <option value="">All</option>
            <option value="active">Active</option>
            <option value="out_of_service">Out of service</option>
            <option value="retired">Retired</option>
          </select>
        </label>
      </div>

      <DataTable data={data} columns={[
        { key: 'name', header: 'Name', render: (r) => (
          <div>
            <div className="font-medium">{r.name}</div>
            {soonExpiring.has(r.id) && <div className="badge badge-warning badge-sm mt-1">Warranty expiring</div>}
          </div>
        ) },
        { key: 'deviceCode', header: 'Code' },
        { key: 'status', header: 'Status' },
      ]} />
    </div>
  )
}
