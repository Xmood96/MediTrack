import { Navigate, Outlet } from 'react-router-dom'
import { useAuthContext } from '../context/AuthContext'
import type { Role } from '../Types'

function homeForRole(role: Role | null) {
  if (role === 'admin') return '/admin'
  if (role === 'mgmt') return '/management/devices'
  if (role === 'deptUser') return '/reports/new'
  return '/devices'
}

export default function ProtectedRoute({ allow }: { allow: Role[] }) {
  const { user, profile, loading } = useAuthContext()
  const role = profile.role

  if (loading) return <div className="flex items-center justify-center h-64">Loading...</div>
  if (!user) return <Navigate to="/login" replace />
  if (profile.active === false) return <Navigate to="/account-inactive" replace />
  if (user && role === null) return <div className="flex items-center justify-center h-64">Loading...</div>
  if (role === null || !allow.includes(role as Role)) return <Navigate to={homeForRole(role)} replace />
  return <Outlet />
}
