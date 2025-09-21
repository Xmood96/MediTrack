import { BrowserRouter, Routes, Route, useNavigate, useLocation } from 'react-router-dom'
import LoginPage from '../pages/LoginPage'
import ProtectedRoute from './ProtectedRoute'
import AdminDashboardPage from '../pages/admin/AdminDashboardPage'
import ManageDevicesPage from '../pages/admin/ManageDevicesPage'
import DepartmentsPage from '../pages/admin/DepartmentsPage'
import UsersPage from '../pages/admin/UsersPage'
import ReportsPage from '../pages/admin/ReportsPage'
import SparePartsPage from '../pages/admin/SparePartsPage'
import DepartmentDeviceListPage from '../pages/deptUser/DepartmentDeviceListPage'
import SubmitReportPage from '../pages/deptUser/SubmitReportPage'
import ReportsListPage from '../pages/deptUser/ReportsListPage'
import ManagementDevicesPage from '../pages/management/ManagementDevicesPage'
import ManagementReportsPage from '../pages/management/ManagementReportsPage'
import type { Role } from '../Types'
import AccountInactivePage from '../pages/AccountInactivePage'
import TechReportsPage from '../pages/tech/TechReportsPage'
import { useAuthContext } from '../context/AuthContext'
import { useEffect } from 'react'

function homeForRole(role: Role | null) {
  if (role === 'admin') return '/admin'
  if (role === 'mgmt') return '/management/devices'
  if (role === 'tech') return '/management/devices'
  if (role === 'deptUser') return '/reports/new'
  return '/devices'
}

function AuthWatcher() {
  const { user, profile, loading } = useAuthContext()
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    if (loading) return
    // when signed out, always go to login unless already there or account inactive
    if (!user) {
      if (location.pathname !== '/login' && location.pathname !== '/account-inactive') {
        navigate('/login', { replace: true })
      }
      return
    }
    // when signed in and on login page, redirect to role home
    if (user && (location.pathname === '/login' || location.pathname === '/')) {
      if (profile.active === false) {
        navigate('/account-inactive', { replace: true })
        return
      }
      if (profile.role === null) return // wait until role known
      const dest = homeForRole(profile.role as any)
      if (dest && location.pathname !== String(dest)) navigate(String(dest), { replace: true })
    }
  }, [user, profile.role, profile.active, loading, navigate, location.pathname])

  return null
}

function HomeRedirect() {
  const { user, profile, loading } = useAuthContext()
  const navigate = useNavigate()

  useEffect(() => {
    if (loading) return
    if (!user) {
      navigate('/login', { replace: true })
      return
    }
    if (profile.active === false) {
      navigate('/account-inactive', { replace: true })
      return
    }
    if (profile.role === null) return // wait for role
    navigate(homeForRole(profile.role), { replace: true })
  }, [user, profile.role, profile.active, loading, navigate])

  return null
}

export default function AppRoutes() {
  return (
    <BrowserRouter>
      <AuthWatcher />
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/account-inactive" element={<AccountInactivePage />} />

        <Route element={<ProtectedRoute allow={['admin'] as Role[]} />}>
          <Route path="/admin" element={<AdminDashboardPage />} />
          <Route path="/admin/AdminDashboardPage" element={<AdminDashboardPage />} />
          <Route path="/admin/devices" element={<ManageDevicesPage />} />
          <Route path="/admin/departments" element={<DepartmentsPage />} />
          <Route path="/admin/users" element={<UsersPage />} />
          <Route path="/admin/spare-parts" element={<SparePartsPage />} />
          <Route path="/admin/reports" element={<ReportsPage />} />
        </Route>

        <Route element={<ProtectedRoute allow={['admin','mgmt'] as Role[]} />}>
          <Route path="/admin/spare-parts" element={<SparePartsPage />} />
        </Route>

        <Route element={<ProtectedRoute allow={['deptUser', 'admin', 'mgmt', 'tech'] as Role[]} />}>
          <Route path="/devices" element={<DepartmentDeviceListPage />} />
          <Route path="/reports" element={<ReportsListPage />} />
          <Route path="/reports/new" element={<SubmitReportPage />} />
          <Route path="/management/devices" element={<ManagementDevicesPage />} />
          <Route path="/management/reports" element={<ManagementReportsPage />} />
        </Route>

        <Route element={<ProtectedRoute allow={['tech'] as Role[]} />}>
          <Route path="/tech/reports" element={<TechReportsPage />} />
          <Route path="/admin/devices" element={<ManageDevicesPage />} />
        </Route>

        <Route path="/" element={<HomeRedirect />} />
        <Route path="*" element={<div className="p-6">Not found</div>} />
      </Routes>
    </BrowserRouter>
  )
}
