import { useNavigate } from 'react-router-dom'
import Header from '../components/common/Header'
import Sidebar from '../components/common/Sidebar'
import BottomNav from '../components/common/BottomNav'
import { useAuthContext } from '../context/AuthContext'

export default function AccountInactivePage() {
  const { signOutApp } = useAuthContext()
  const nav = useNavigate()
  return (
    <div className="flex">
      <Sidebar />
      <div className="flex-1 min-h-screen">
        <Header />
        <main className="p-4 md:p-6 space-y-4">
          <div className="max-w-xl p-6 rounded-box bg-base-100 shadow">
            <h1 className="text-2xl font-semibold mb-2">Account Inactive</h1>
            <p className="opacity-80 mb-4">Your account has been deactivated. Please contact your administrator for assistance.</p>
            <div className="flex gap-2">
              <button className="btn" onClick={() => nav('/login', { replace: true })}>Back to login</button>
              <button className="btn btn-outline" onClick={async () => { await signOutApp(); nav('/login', { replace: true }) }}>Sign out</button>
            </div>
          </div>
        </main>
      </div>
      <BottomNav />
    </div>
  )
}
