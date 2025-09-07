import { Link, useLocation } from 'react-router-dom'
import { useAuthContext } from '../../context/AuthContext'
import { LayoutDashboard, Wrench, ClipboardList, Package } from 'lucide-react'

export default function BottomNav() {
  const { role } = useAuthContext()
  const { pathname } = useLocation()
  const active = (p: string) => (pathname === p ? 'active' : '')
  return (
    <div className="btm-nav lg:hidden z-50">
      <Link to="/devices" className={active('/devices')}><Package size={18} /><span className="btm-nav-label">Devices</span></Link>
      <Link to="/reports/new" className={active('/reports/new')}><ClipboardList size={18} /><span className="btm-nav-label">Report</span></Link>
      {(role === 'admin' || role === 'mgmt') && (
        <Link to="/admin" className={active('/admin')}><LayoutDashboard size={18} /><span className="btm-nav-label">Dashboard</span></Link>
      )}
      {role === 'admin' && (
        <Link to="/admin/devices" className={active('/admin/devices')}><Wrench size={18} /><span className="btm-nav-label">Manage</span></Link>
      )}
    </div>
  )
}
