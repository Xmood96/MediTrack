import { useEffect, useMemo, useState } from 'react'
import { watchDevices } from '../../api/deviceService'
import { watchReports } from '../../api/reportService'
import { listDepartments } from '../../api/departmentService'
import { Wrench, Package, Activity, ShieldAlert, Plus, Users, ClipboardList, Building2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { fmtDate } from '../../utils/date'
export default function Dashboard() {
  const [devices, setDevices] = useState<any[]>([])
  const [reports, setReports] = useState<any[]>([])
  const [deptMap, setDeptMap] = useState<Record<string, any>>({})

   
  useEffect(() => {
    const unsubDevices = watchDevices(undefined, setDevices)
    const unsubReports = watchReports(undefined, setReports)
    listDepartments().then((ds) => {
      const m: Record<string, any> = {}
      ds.forEach((d: any) => { m[d.id] = d })
      setDeptMap(m)
    }).catch(() => {})
    return () => { unsubDevices(); unsubReports() }
  }, [])

  const stats = useMemo(() => ({
    devices: devices.length,
    active: devices.filter((d) => d.status === 'active').length,
    out: devices.filter((d) => d.status === 'out_of_service').length,
    retired: devices.filter((d) => d.status === 'retired').length,
  }), [devices])

  const deptCounts = useMemo(() => {
    const map = new Map<string, number>()
    reports.forEach((r: any) => map.set(r.departmentId, (map.get(r.departmentId) || 0) + 1))
    return Array.from(map.entries()).map(([dept, count]) => ({ dept, count }))
  }, [reports])

  const max = useMemo(() => Math.max(1, ...deptCounts.map((d) => d.count)), [deptCounts])


  const recent = useMemo(() => reports.slice(0, 5), [reports])

  return (
    <div className="space-y-6">
      <div className="grid gap-4 grid-cols-2 md:grid-cols-4">
        <StatCard title="Devices" value={stats.devices} icon={<Package className="opacity-70" />} />
        <StatCard title="Active" value={stats.active} icon={<Activity className="text-success" />} />
        <StatCard title="Out of service" value={stats.out} icon={<Wrench className="text-warning" />} />
        <StatCard title="Retired" value={stats.retired} icon={<ShieldAlert className="text-error" />} />
      </div>

      <div className="grid grid-cols-1 gap-6 z-10">
        <div className="card bg-base-100 shadow lg:col-span-2">
          <div className="card-body">
            <div className="flex items-center justify-between">
              <h3 className="card-title">Reports per department</h3>
              <Link className="btn btn-ghost btn-sm gap-2" to="/admin/reports"><ClipboardList size={16} /> View all</Link>
            </div>
                    <div className="mt-4 space-y-2">
              {deptCounts.map((d, i) => (
                <div key={`${String(d.dept ?? 'dept')}-${i}`} className="flex items-center gap-3">
                  <span className="w-28 text-sm truncate">{deptMap[d.dept]?.code || deptMap[d.dept]?.name || d.dept}</span>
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
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <Link to="/admin/devices" className="flex items-center gap-3 p-3 rounded-lg bg-primary/10 hover:bg-primary/20 transition">
                <div className="w-10 h-10 rounded-md flex items-center justify-center bg-primary text-base-100"><Plus size={16} /></div>
                <div className="text-sm font-medium">Add device</div>
              </Link>

              <Link to="/admin/departments" className="flex items-center gap-3 p-3 rounded-lg bg-secondary/10 hover:bg-secondary/20 transition">
                <div className="w-10 h-10 rounded-md flex items-center justify-center bg-secondary text-base-100"><Building2 size={16} /></div>
                <div className="text-sm font-medium">Departments</div>
              </Link>

              <Link to="/admin/users" className="flex items-center gap-3 p-3 rounded-lg hover:bg-base-200 transition">
                <div className="w-10 h-10 rounded-md flex items-center justify-center bg-primary/5 text-primary"><Users size={16} /></div>
                <div className="text-sm font-medium">Users</div>
              </Link>

              <Link to="/admin/reports" className="flex items-center gap-3 p-3 rounded-lg hover:bg-base-200 transition">
                <div className="w-10 h-10 rounded-md flex items-center justify-center bg-secondary/5 text-secondary"><ClipboardList size={16} /></div>
                <div className="text-sm font-medium">Reports</div>
              </Link>
            </div>
          </div>
        </div>

        <div className="card bg-base-100 shadow xl:col-span-2 z-10">
          <div className="card-body">
            <div className="flex items-center justify-between">
              <h3 className="card-title">Recent reports</h3>
              <div className="text-sm text-gray-500">Updated: {fmtDate(new Date())}</div>
            </div>
            <div className="overflow-x-auto mt-2">
              <table className="table table-compact w-full">
                <thead>
                  <tr className="text-sm text-gray-600">
                    <th className="bg-base-200">Subject</th>
                    <th className="bg-base-200">Priority</th>
                    <th className="bg-base-200">Status</th>
                    <th className="bg-base-200">Department</th>
                  </tr>
                </thead>
                <tbody>
                  {recent.map((r, i) => (
                    <tr key={`${r.id ?? i}`} className="hover:bg-base-100">
                      <td className="font-medium">{r.subject}</td>
                      <td><span className={`px-2 py-1 rounded text-xs font-semibold ${r.priority === 'high' ? 'bg-error/10 text-error' : r.priority === 'medium' ? 'bg-warning/10 text-warning' : 'bg-success/10 text-success'}`}>{r.priority}</span></td>
                      <td><span className={`px-2 py-1 rounded text-xs font-semibold ${r.status === 'closed' ? 'bg-neutral/10 text-neutral' : 'bg-primary/10 text-primary'}`}>{r.status.replace('_', ' ')}</span></td>
                      <td className="text-sm">{deptMap[r.departmentId]?.code || deptMap[r.departmentId]?.name || r.departmentId}</td>
                    </tr>
                  ))}
                  {!recent.length && <tr><td colSpan={4} className="text-sm opacity-70">No reports</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function StatCard({ title, value, icon }: { title: string; value: number; icon: React.ReactNode }) {
  return (
    <div className="stat bg-base-100 shadow rounded-lg">
      <div className="stat-figure">
        <div className="w-12 h-12 rounded-md flex items-center justify-center bg-primary/10 text-primary">{icon}</div>
      </div>
      <div className="stat-title text-sm text-gray-500">{title}</div>
      <div className="stat-value text-2xl font-semibold">{value}</div>
    </div>
  )
}
