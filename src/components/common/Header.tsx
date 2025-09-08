import { useAuthContext } from '../../context/AuthContext'
import { LogOut, UserCircle, Moon, Sun } from 'lucide-react'
import { useEffect, useState } from 'react'

export default function Header() {
  const { user, signOutApp } = useAuthContext()
  const [theme, setTheme] = useState<string>(() => localStorage.getItem('theme') || 'meditrack')
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    localStorage.setItem('theme', theme)
  }, [theme])

  const toggleTheme = () => setTheme((t) => (t === 'meditrack' ? 'meditrack-dark' : 'meditrack'))

  return (
    <header className="navbar bg-base-100 border-b sticky top-0 z-40">
      <div className="flex-1 px-2 text-lg font-semibold">MediTrack</div>
      <div className="flex-none flex items-center gap-1">
        <button className="btn btn-ghost btn-circle" aria-label="Toggle theme" onClick={toggleTheme}>
          {theme === 'meditrack' ? <Moon size={18} /> : <Sun size={18} />}
        </button>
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
