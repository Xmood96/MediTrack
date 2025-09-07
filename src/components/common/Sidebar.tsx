import { Link, useLocation } from 'react-router-dom'
import { useAuthContext } from '../../context/AuthContext'
import { LayoutDashboard, Wrench, LogOut, ClipboardList, Package, Users, Building2 } from 'lucide-react'

export default function Sidebar() {
  const { profile, signOutApp } = useAuthContext()
  const role = profile.role
  const { pathname } = useLocation()
  const item = (to: string, label: string, icon: React.ReactNode) => (
    <li>
      <Link to={to} className={pathname === to ? 'active' : ''}>
        {icon}
        <span>{label}</span>
      </Link>
    </li>
  )

  return (
    <aside className="hidden lg:flex w-64 h-screen sticky top-0 bg-base-200">
      <nav className="menu p-4 w-full">
        <h2 className="menu-title">MediTrack</h2>
        <ul>
          {role !== 'mgmt' && item('/devices', 'Devices', <Package size={18} />)}
          {role !== 'mgmt' && item('/reports/new', 'Report issue', <ClipboardList size={18} />)}
          {(role === 'admin' || role === 'mgmt') && item('/admin', 'Dashboard', <LayoutDashboard size={18} />)}
          {role === 'admin' && item('/admin/devices', 'Manage devices', <Wrench size={18} />)}
          {role === 'admin' && item('/admin/departments', 'Departments', <Building2 size={18} />)}
          {role === 'admin' && item('/admin/users', 'Users', <Users size={18} />)}
          {(role === 'admin' || role === 'mgmt') && item(role === 'mgmt' ? '/management/reports' : '/admin/reports', 'Reports', <ClipboardList size={18} />)}
          {role === 'mgmt' && item('/management/devices', 'All Devices', <Package size={18} />)}
        </ul>
        <div className="mt-auto">
          <button className="btn btn-ghost w-full gap-2" onClick={() => signOutApp()}>
            <LogOut size={18} /> Sign out
          </button>
        </div>
      </nav>
    </aside>
  )
}
