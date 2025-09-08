import { useAuthContext } from '../../context/AuthContext'
import { LogOut, UserCircle, Moon, Sun, ClipboardList, Wrench } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { watchReports } from '../../api/reportService'
import { watchDevices, getDevice } from '../../api/deviceService'
import { listDepartments } from '../../api/departmentService'

export default function Header() {
  const navigate = useNavigate()
  const { user, signOutApp, profile } = useAuthContext()
  const [theme, setTheme] = useState<string>(() => localStorage.getItem('theme') || 'meditrack')
  const [reportItems, setReportItems] = useState<any[]>([])
  const [ppmItems, setPpmItems] = useState<any[]>([])
  const [deptName, setDeptName] = useState<string>('')
  const [deptMap, setDeptMap] = useState<Record<string,string>>({})
  const [deviceNames, setDeviceNames] = useState<Record<string,string>>({})

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    localStorage.setItem('theme', theme)
  }, [theme])

  useEffect(() => {
    // load department name for dept users
    let mounted = true
    if (profile.departmentId) {
      listDepartments().then((ds) => {
        if (!mounted) return
        const d = ds.find((x) => x.id === profile.departmentId)
        setDeptName(d?.name || '')
      }).catch(() => { if (mounted) setDeptName('') })
    } else {
      setDeptName('')
    }
    return () => { mounted = false }
  }, [profile.departmentId])


  useEffect(() => {
    if (profile.role === 'admin') {
      const unsubR = watchReports(undefined, (rs) => {
        const open = rs.filter((r: any) => r.status === 'open').slice(0, 5)
        setReportItems(open)
        // fetch device names for open reports
        const ids = Array.from(new Set(open.map((r: any) => r.deviceId).filter(Boolean)))
        const missing = ids.filter((id) => !deviceNames[id])
        if (missing.length) {
          Promise.all(missing.map((id) => getDevice(id).catch(() => null))).then((res) => {
            const map: Record<string,string> = {}
            missing.forEach((id, idx) => { const d = res[idx]; map[id] = d ? d.name : id })
            setDeviceNames((prev) => ({ ...prev, ...map }))
          })
        }
      })
      const unsubD = watchDevices(undefined, (ds) => {
        const now = new Date(); const soon = new Date(now.getTime() + 7 * 86400000)
        const near = ds.filter((d: any) => d.nextPpm && new Date(d.nextPpm) <= soon).slice(0, 5)
        setPpmItems(near)
      })

      // load departments map for admin
      listDepartments().then((ds) => {
        const m: Record<string,string> = {}
        ds.forEach((d: any) => { m[d.id] = d.name })
        setDeptMap(m)
      }).catch(() => {})

      return () => { unsubR(); unsubD() }
    }
  }, [profile.role])

  const toggleTheme = () => setTheme((t) => (t === 'meditrack' ? 'meditrack-dark' : 'meditrack'))

  return (
    <header className="navbar bg-base-100 border-b sticky top-0 z-40">
      <div className="flex-1 px-2">
        <div className="text-lg font-semibold">MediTrack</div>
        {profile.role === 'deptUser' && deptName && <div className="text-sm opacity-70">Department: {deptName}</div>}
      </div>
      <div className="flex-none flex items-center gap-1">
        {profile.role === 'admin' && (
          <>
            <div className="dropdown dropdown-end">
              <div tabIndex={0} role="button" className="btn btn-ghost btn-circle indicator" aria-label="Reports notifications">
                <span className="indicator-item badge badge-primary badge-sm">{reportItems.length}</span>
                <ClipboardList size={18} />
              </div>
              <div tabIndex={0} className="dropdown-content menu bg-base-100 rounded-box z-[1] w-72 p-2 shadow">
                <div className="menu-title">Open reports</div>
                {reportItems.map((r, i) => (
                  <button key={`${r.id ?? 'report'}-${i}`} onClick={() => navigate(`/admin/reports?reportId=${r.id}`)} className="w-full text-left px-2 py-2 text-sm hover:bg-base-200">
                    <div className="font-medium truncate">{r.subject}</div>
                    <div className="opacity-70 text-xs">{deviceNames[r.deviceId] || r.deviceId || '-'} · {deptMap[r.departmentId] || r.departmentId}</div>
                  </button>
                ))}
                {!reportItems.length && <div className="px-2 py-2 text-sm opacity-70">No open reports</div>}
              </div>
            </div>
            <div className="dropdown dropdown-end">
              <div tabIndex={0} role="button" className="btn btn-ghost btn-circle indicator" aria-label="PPM notifications">
                <span className="indicator-item badge badge-warning badge-sm">{ppmItems.length}</span>
                <Wrench size={18} />
              </div>
              <div tabIndex={0} className="dropdown-content menu bg-base-100 rounded-box z-[1] w-72 p-2 shadow">
                <div className="menu-title">Upcoming PPM (7 days)</div>
                {ppmItems.map((d, i) => (
                  <div key={`${d.id ?? 'ppm'}-${i}`} className="px-2 py-1 text-sm">
                    <div className="font-medium truncate">{d.name}</div>
                    <div className="opacity-70">Due {new Date(d.nextPpm).toLocaleDateString()}</div>
                  </div>
                ))}
                {!ppmItems.length && <div className="px-2 py-2 text-sm opacity-70">No upcoming PPM</div>}
              </div>
            </div>
          </>
        )}

        <button className="btn btn-ghost btn-circle" aria-label="Toggle theme" onClick={toggleTheme}>
          {theme === 'meditrack' ? <Moon size={18} /> : <Sun size={18} />}
        </button>
        <div className="dropdown dropdown-end">
          <div tabIndex={0} role="button" className="btn btn-ghost btn-circle avatar">
            <div className="w-8 rounded-full flex items-center justify-center">
              <UserCircle />
            </div>
          </div>
          <ul tabIndex={0} className="dropdown-content menu bg-base-100 rounded-box z-[1] w-52 p-2 shadow">
            <li className="menu-title">{user?.email}</li>
            <li>
              <button onClick={() => signOutApp()} className="gap-2"><LogOut size={16} /> Logout</button>
            </li>
          </ul>
        </div>
      </div>
    </header>
  )
}
