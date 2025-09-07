import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import LoginPage from '../pages/LoginPage'
import ProtectedRoute from './ProtectedRoute'
import AdminDashboardPage from '../pages/admin/AdminDashboardPage'
import ManageDevicesPage from '../pages/admin/ManageDevicesPage'
import DepartmentDeviceListPage from '../pages/deptUser/DepartmentDeviceListPage'
import SubmitReportPage from '../pages/deptUser/SubmitReportPage'

export default function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        <Route element={<ProtectedRoute allow={["admin"] as any} />}> 
          <Route path="/admin" element={<AdminDashboardPage />} />
          <Route path="/admin/devices" element={<ManageDevicesPage />} />
        </Route>

        <Route element={<ProtectedRoute allow={["deptUser", "admin", "mgmt"] as any} />}> 
          <Route path="/devices" element={<DepartmentDeviceListPage />} />
          <Route path="/reports/new" element={<SubmitReportPage />} />
        </Route>

        <Route path="/" element={<Navigate to="/devices" replace />} />
        <Route path="*" element={<div className="p-6">Not found</div>} />
      </Routes>
    </BrowserRouter>
  )
}
