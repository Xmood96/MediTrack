import { useState, useRef, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuthContext } from '../../context/AuthContext'
import { LayoutDashboard, Wrench, ClipboardList, Package, Users, Building2, Boxes, Plus } from 'lucide-react'

export default function BottomNav() {
  const { profile } = useAuthContext()
  const role = profile.role
  const nav = useNavigate()
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (!open) return
      if (!ref.current) return
      if (e.target instanceof Node && !ref.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('click', onDoc)
    return () => document.removeEventListener('click', onDoc)
  }, [open])

  const items: { to: string; label: string }[] = []
  items.push({ to: '/reports/new', label: 'Report' })
  if (role === 'admin' || role === 'mgmt') items.push({ to: '/admin', label: 'Dashboard' })
  if (role === 'admin') items.push({ to: '/admin/devices', label: 'Manage' })
  if (role === 'admin') items.push({ to: '/admin/departments', label: 'Depts' })
  if (role === 'admin') items.push({ to: '/admin/users', label: 'Users' })
  if (role === 'admin' || role === 'mgmt') items.push({ to: role === 'mgmt' ? '/management/reports' : '/admin/reports', label: 'Reports' })
  if (role === 'admin') items.push({ to: '/admin/spare-parts', label: 'Spares' })
  if (role === 'mgmt') items.push({ to: '/management/devices', label: 'All Devices' })

  const icons: Record<string, React.ReactNode> = {
    Report: <ClipboardList size={18} />,
    Devices: <Package size={18} />,
    Dashboard: <LayoutDashboard size={18} />,
    Manage: <Wrench size={18} />,
    Depts: <Building2 size={18} />,
    Users: <Users size={18} />,
    Reports: <ClipboardList size={18} />,
    Spares: <Boxes size={18} />,
    'All Devices': <Package size={18} />,
  }

  return (
    <div className="lg:hidden">
      <div ref={ref} className="fixed right-6 bottom-6 z-50">
        <button aria-label="Open menu" className="btn btn-primary btn-circle w-14 h-14 flex items-center justify-center shadow-lg" onClick={() => setOpen((s) => !s)}>
          <Plus size={20} />
        </button>

        {open && (
          <div className="mt-3 w-44 bg-base-100 shadow-lg rounded-lg p-2 flex flex-col gap-2">
            {items.map((it) => {
              const active = pathname === it.to
              return (
                <button key={it.to} onClick={() => { nav(it.to); setOpen(false) }} className={`flex items-center gap-3 p-2 rounded transition-all duration-150 ${active ? 'bg-primary/10 shadow-md' : 'hover:bg-base-200 hover:shadow-sm'}`} aria-label={it.label}>
                  <span className={`w-8 h-8 inline-flex items-center justify-center rounded-md transition-colors duration-200 ${active ? 'bg-primary text-base-100 scale-105' : 'text-primary'}`}>{icons[it.label]}</span>
                  <span className={`font-medium text-sm ${active ? 'text-secondary' : ''}`}>{it.label}</span>
                </button>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
