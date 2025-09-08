import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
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

export default function AppRoutes() {
  return (
    <BrowserRouter>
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

        <Route element={<ProtectedRoute allow={['deptUser', 'admin', 'mgmt'] as Role[]} />}>
          <Route path="/devices" element={<DepartmentDeviceListPage />} />
          <Route path="/reports" element={<ReportsListPage />} />
          <Route path="/reports/new" element={<SubmitReportPage />} />
          <Route path="/management/devices" element={<ManagementDevicesPage />} />
          <Route path="/management/reports" element={<ManagementReportsPage />} />
        </Route>

        <Route path="/" element={<Navigate to="/devices" replace />} />
        <Route path="*" element={<div className="p-6">Not found</div>} />
      </Routes>
    </BrowserRouter>
  )
}
