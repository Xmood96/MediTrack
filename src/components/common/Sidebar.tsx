import { Link, useLocation } from 'react-router-dom'
import { useAuthContext } from '../../context/AuthContext'
import { LayoutDashboard, Wrench, LogOut, ClipboardList, Package, Users, Building2, ChevronLeft, ChevronRight, Boxes } from 'lucide-react'
import { useEffect, useState } from 'react'

export default function Sidebar() {
  const { profile, signOutApp } = useAuthContext()
  const role = profile.role
  const { pathname } = useLocation()
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try { return localStorage.getItem('sidebar-collapsed') === '1' } catch { return false }
  })
  useEffect(() => {
    try { localStorage.setItem('sidebar-collapsed', collapsed ? '1' : '0') } catch {}
  }, [collapsed])

  const Item = ({ to, label, icon }: { to: string; label: string; icon: React.ReactNode }) => (
    <li className={collapsed ? 'tooltip tooltip-right' : ''} data-tip={collapsed ? label : undefined}>
      <Link to={to} className={pathname === to ? 'active' : ''}>
        {icon}
        <span className={collapsed ? 'hidden' : ''}>{label}</span>
      </Link>
    </li>
  )

  return (
    <aside className={`hidden lg:flex ${collapsed ? 'w-16' : 'w-64'} h-screen sticky top-0 bg-base-200`}>
      <nav className={`menu ${collapsed ? 'p-2' : 'p-4'} w-full`}>
        <div className={`flex items-center ${collapsed ? 'justify-center' : 'justify-between'} mb-2`}>
          {!collapsed && <h2 className="menu-title">MediTrack</h2>}
          <button aria-label="Toggle sidebar" className="btn btn-ghost btn-xs" onClick={() => setCollapsed((v) => !v)}>
            {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          </button>
        </div>
        <ul>
          {(role === 'admin' || role === 'mgmt') && <Item to="/admin" label="Dashboard" icon={<LayoutDashboard size={18} />} />}
          {role === 'admin' && <Item to="/admin/devices" label="Manage devices" icon={<Wrench size={18} />} />}
          {role === 'admin' && <Item to="/admin/departments" label="Departments" icon={<Building2 size={18} />} />}
          {role === 'admin' && <Item to="/admin/users" label="Users" icon={<Users size={18} />} />}
          {role === 'admin' && <Item to="/admin/spare-parts" label="Spare parts" icon={<Boxes size={18} />} />}
          {(role === 'admin' || role === 'mgmt') && <Item to={role === 'mgmt' ? '/management/reports' : '/admin/reports'} label="Reports" icon={<ClipboardList size={18} />} />}
          {role === 'mgmt' && <Item to="/management/devices" label="All Devices" icon={<Package size={18} />} />}
          {(role === 'admin') && <Item to="/devices" label="Devices" icon={<Package size={18} />} />}
          {role !== 'mgmt' && <Item to="/reports/new" label="Report issue" icon={<ClipboardList size={18} />} />}
          {role === 'deptUser' && <Item to="/reports" label="My Reports" icon={<ClipboardList size={18} />} />}
        </ul>
        <div className="mt-auto">
          <button className={`btn btn-ghost ${collapsed ? 'btn-square' : 'w-full gap-2'}`} onClick={() => signOutApp()}>
            <LogOut size={18} />
            <span className={collapsed ? 'hidden' : ''}>Sign out</span>
          </button>
        </div>
      </nav>
    </aside>
  )
}
