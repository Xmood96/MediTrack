import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthContext } from '../context/AuthContext'

export default function LoginPage() {
  const { signIn, user, role } = useAuthContext()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const nav = useNavigate()

  useEffect(() => {
    if (user) {
      if (role === 'admin') nav('/admin', { replace: true })
      else nav('/devices', { replace: true })
    }
  }, [user, role, nav])

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setErr(null)
    setLoading(true)
    try {
      await signIn(email, password)
    } catch (e: any) {
      setErr(e.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-base-200">
      <form onSubmit={onSubmit} className="card bg-base-100 w-full max-w-sm shadow-xl">
        <div className="card-body">
          <h2 className="card-title">MediTrack Login</h2>
          {err && <div className="alert alert-error"><span>{err}</span></div>}
          <label className="form-control">
            <span className="label-text">Email</span>
            <input className="input input-bordered" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </label>
          <label className="form-control">
            <span className="label-text">Password</span>
            <input className="input input-bordered" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </label>
          <button className="btn btn-primary" disabled={loading} type="submit">{loading ? 'Signing in...' : 'Sign In'}</button>
        </div>
      </form>
    </div>
  )
}
