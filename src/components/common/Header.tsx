import { useAuthContext } from '../../context/AuthContext'
import { LogOut, UserCircle } from 'lucide-react'

export default function Header() {
  const { user, signOutApp } = useAuthContext()
  return (
    <header className="navbar bg-base-100 border-b sticky top-0 z-40">
      <div className="flex-1 px-2 text-lg font-semibold">MediTrack</div>
      <div className="flex-none">
        <div className="dropdown dropdown-end">
          <div tabIndex={0} role="button" className="btn btn-ghost btn-circle avatar">
            <div className="w-8 rounded-full flex items-center justify-center">
              <UserCircle />
            </div>
          </div>
          <ul tabIndex={0} className="dropdown-content menu bg-base-100 rounded-box z-[1] w-52 p-2 shadow">
            <li className="menu-title">{user?.email}</li>
            <li>
              <button onClick={() => signOutApp()} className="gap-2"><LogOut size={16} /> Logout</button>
            </li>
          </ul>
        </div>
      </div>
    </header>
  )
}
