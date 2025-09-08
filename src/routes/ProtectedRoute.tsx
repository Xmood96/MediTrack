import { Navigate, Outlet } from 'react-router-dom'
import { useAuthContext } from '../context/AuthContext'
import type { Role } from '../Types'

export default function ProtectedRoute({ allow }: { allow: Role[] }) {
  const { user, profile, loading } = useAuthContext()
  const role = profile.role

  if (loading) return <div className="flex items-center justify-center h-64">Loading...</div>
  if (!user) return <Navigate to="/login" replace />
  if (profile.active === false) return <Navigate to="/account-inactive" replace />
  if (!role || !allow.includes(role)) return <div className="p-6">Access denied</div>
  return <Outlet />
}
