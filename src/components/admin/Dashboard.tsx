import { useEffect, useMemo, useState } from 'react'
import { listDevices } from '../../api/deviceService'
import { listReports } from '../../api/reportService'
import { Wrench, Package, Activity, ShieldAlert, Plus, Users, ClipboardList, Building2 } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function Dashboard() {
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({ devices: 0, active: 0, out: 0, retired: 0 })
  const [deptCounts, setDeptCounts] = useState<{ dept: string; count: number }[]>([])
  const [alerts, setAlerts] = useState<{ id: string; name: string; warrantyEnd?: Date }[]>([])
  const [recent, setRecent] = useState<any[]>([])

  useEffect(() => {
    async function load() {
      setLoading(true)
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
      const now = new Date(); const soon = new Date(now.getTime() + 3 * 86400000)
      setAlerts(ds.filter((d) => d.warrantyEnd && d.warrantyEnd <= soon).map((d) => ({ id: d.id, name: d.name, warrantyEnd: d.warrantyEnd })))
      setRecent(rs.slice(0, 5))
      setLoading(false)
    }
    load()
  }, [])

  const max = useMemo(() => Math.max(1, ...deptCounts.map((d) => d.count)), [deptCounts])

  return (
    <div className="space-y-6">
      <div className="grid gap-4 grid-cols-2 md:grid-cols-4">
        <StatCard title="Devices" value={stats.devices} icon={<Package className="opacity-70" />} />
        <StatCard title="Active" value={stats.active} icon={<Activity className="text-success" />} />
        <StatCard title="Out of service" value={stats.out} icon={<Wrench className="text-warning" />} />
        <StatCard title="Retired" value={stats.retired} icon={<ShieldAlert className="text-error" />} />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="card bg-base-100 shadow xl:col-span-2">
          <div className="card-body">
            <div className="flex items-center justify-between">
              <h3 className="card-title">Reports per department</h3>
              <Link className="btn btn-ghost btn-sm gap-2" to="/admin/reports"><ClipboardList size={16} /> View all</Link>
            </div>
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

        <div className="card bg-base-100 shadow">
          <div className="card-body">
            <h3 className="card-title">Quick actions</h3>
            <div className="grid grid-cols-2 gap-2">
              <Link to="/admin/devices" className="btn btn-outline gap-2"><Plus size={16} /> Add device</Link>
              <Link to="/admin/departments" className="btn btn-outline gap-2"><Building2 size={16} /> Departments</Link>
              <Link to="/admin/users" className="btn btn-outline gap-2"><Users size={16} /> Users</Link>
              <Link to="/admin/reports" className="btn btn-outline gap-2"><ClipboardList size={16} /> Reports</Link>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="card bg-base-100 shadow">
          <div className="card-body">
            <h3 className="card-title">Warranty alerts (3 days)</h3>
            <ul className="space-y-2">
              {alerts.map((a) => (
                <li key={a.id} className="flex items-center justify-between text-sm">
                  <span className="truncate">{a.name}</span>
                  <span className="badge badge-warning">{a.warrantyEnd?.toLocaleDateString()}</span>
                </li>
              ))}
              {!alerts.length && <div className="text-sm opacity-70">No imminent expiries</div>}
            </ul>
          </div>
        </div>

        <div className="card bg-base-100 shadow xl:col-span-2">
          <div className="card-body">
            <h3 className="card-title">Recent reports</h3>
            <div className="overflow-x-auto">
              <table className="table table-zebra table-sm">
                <thead><tr><th>Subject</th><th>Priority</th><th>Status</th><th>Department</th></tr></thead>
                <tbody>
                  {recent.map((r) => (
                    <tr key={r.id} className="hover">
                      <td>{r.subject}</td><td>{r.priority}</td><td>{r.status}</td><td>{r.departmentId}</td>
                    </tr>
                  ))}
                  {!recent.length && <tr><td colSpan={4} className="text-sm opacity-70">No reports</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {loading && <div className="skeleton h-24 w-full" />}
    </div>
  )
}

function StatCard({ title, value, icon }: { title: string; value: number; icon: React.ReactNode }) {
  return (
    <div className="stat bg-base-100 shadow rounded-box">
      <div className="stat-figure">{icon}</div>
      <div className="stat-title">{title}</div>
      <div className="stat-value">{value}</div>
    </div>
  )
}
