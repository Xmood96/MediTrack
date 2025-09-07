import { useEffect, useMemo, useState } from 'react'
import { listDevices } from '../../api/deviceService'
import { listReports } from '../../api/reportService'

export default function Dashboard() {
  const [stats, setStats] = useState({ devices: 0, active: 0, out: 0, retired: 0 })
  const [deptCounts, setDeptCounts] = useState<{ dept: string; count: number }[]>([])

  useEffect(() => {
    async function load() {
      const ds = await listDevices()
      const rs = await listReports()
      setStats({
        devices: ds.length,
        active: ds.filter((d) => d.status === 'active').length,
        out: ds.filter((d) => d.status === 'out_of_service').length,
        retired: ds.filter((d) => d.status === 'retired').length,
      })
      const map = new Map<string, number>()
      rs.forEach((r: any) => map.set(r.departmentId, (map.get(r.departmentId) || 0) + 1))
      setDeptCounts(Array.from(map.entries()).map(([dept, count]) => ({ dept, count })))
    }
    load()
  }, [])

  const max = useMemo(() => Math.max(1, ...deptCounts.map((d) => d.count)), [deptCounts])

  return (
    <div className="space-y-6">
      <div className="grid gap-4 grid-cols-2 md:grid-cols-4">
        <div className="stat bg-base-100 shadow"><div className="stat-title">Devices</div><div className="stat-value">{stats.devices}</div></div>
        <div className="stat bg-base-100 shadow"><div className="stat-title">Active</div><div className="stat-value text-success">{stats.active}</div></div>
        <div className="stat bg-base-100 shadow"><div className="stat-title">Out of service</div><div className="stat-value text-warning">{stats.out}</div></div>
        <div className="stat bg-base-100 shadow"><div className="stat-title">Retired</div><div className="stat-value text-error">{stats.retired}</div></div>
      </div>

      <div className="card bg-base-100 shadow">
        <div className="card-body">
          <h3 className="card-title">Reports per department</h3>
          <div className="mt-4 space-y-2">
            {deptCounts.map((d) => (
              <div key={d.dept} className="flex items-center gap-3">
                <span className="w-28 text-sm truncate">{d.dept}</span>
                <div className="h-3 bg-base-200 rounded w-full">
                  <div className="h-3 bg-primary rounded" style={{ width: `${(d.count / max) * 100}%` }} />
                </div>
                <span className="w-8 text-right text-sm">{d.count}</span>
              </div>
            ))}
            {deptCounts.length === 0 && <div className="text-sm opacity-70">No reports yet</div>}
          </div>
        </div>
      </div>
    </div>
  )
}
