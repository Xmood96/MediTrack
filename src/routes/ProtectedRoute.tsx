import { Navigate, Outlet } from 'react-router-dom'
import { useAuthContext } from '../context/AuthContext'
import type { Role } from '../Types'

export default function ProtectedRoute({ allow }: { allow: Role[] }) {
  const { user, role, loading } = useAuthContext()

  if (loading) return <div className="flex items-center justify-center h-64">Loading...</div>
  if (!user) return <Navigate to="/login" replace />
  if (!role || !allow.includes(role)) return <div className="p-6">Access denied</div>
  return <Outlet />
}
