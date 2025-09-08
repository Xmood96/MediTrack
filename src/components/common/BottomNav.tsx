import { Link, useLocation } from 'react-router-dom'
import { useAuthContext } from '../../context/AuthContext'
import { LayoutDashboard, Wrench, ClipboardList, Package, Users, Building2, Boxes } from 'lucide-react'

export default function BottomNav() {
  const { profile } = useAuthContext()
  const role = profile.role
  const { pathname } = useLocation()
  const active = (p: string) => (pathname === p ? 'active' : '')
  return (
    <div className="btm-nav lg:hidden z-50">
      {(role === 'admin' || role === 'mgmt') && <Link to="/devices" className={active('/devices')}><Package size={18} /><span className="btm-nav-label">Devices</span></Link>}
      <Link to="/reports/new" className={active('/reports/new')}><ClipboardList size={18} /><span className="btm-nav-label">Report</span></Link>
      {(role === 'admin' || role === 'mgmt') && (
        <Link to="/admin" className={active('/admin')}><LayoutDashboard size={18} /><span className="btm-nav-label">Dashboard</span></Link>
      )}
      {role === 'admin' && (
        <>
          <Link to="/admin/devices" className={active('/admin/devices')}><Wrench size={18} /><span className="btm-nav-label">Manage</span></Link>
          <Link to="/admin/departments" className={active('/admin/departments')}><Building2 size={18} /><span className="btm-nav-label">Depts</span></Link>
          <Link to="/admin/users" className={active('/admin/users')}><Users size={18} /><span className="btm-nav-label">Users</span></Link>
          <Link to="/admin/spare-parts" className={active('/admin/spare-parts')}><Boxes size={18} /><span className="btm-nav-label">Spares</span></Link>
        </>
      )}
      {role === 'mgmt' && (
        <>
          <Link to="/management/devices" className={active('/management/devices')}><Package size={18} /><span className="btm-nav-label">Devices</span></Link>
          <Link to="/management/reports" className={active('/management/reports')}><ClipboardList size={18} /><span className="btm-nav-label">Reports</span></Link>
        </>
      )}
    </div>
  )
}
