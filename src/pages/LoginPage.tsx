import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthContext } from '../context/AuthContext'
import { Mail, Lock, Eye, EyeOff } from 'lucide-react'
import { motion } from 'framer-motion'
import logo from '../img/logo.png'
export default function LoginPage() {
  const { signIn, user, profile, loading } = useAuthContext()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const nav = useNavigate()

  useEffect(() => {
    if (loading) return
    if (user) {
      if (profile.active === false) {
        nav('/account-inactive', { replace: true })
        return
      }
      if (profile.role === null) return // wait for role to be loaded
      if (profile.role === 'admin') nav('/admin', { replace: true })
      else if (profile.role === 'deptUser') nav('/reports/new', { replace: true })
      else if (profile.role === 'mgmt' || profile.role === 'tech') nav('/management/devices', { replace: true })
      else nav('/devices', { replace: true })
    }
  }, [user, profile.role, profile.active, loading, nav])

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setErr(null)
    setSubmitting(true)
    try {
      await signIn(email, password)
    } catch (e: any) {
      setErr(e.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 md:p-6 bg-gradient-to-br from-primary/10 to-secondary/10">
      <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-2 gap-6">
        <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.35 }} className="hidden md:flex gap-4 flex-col justify-center p-6 bg-base-100 rounded-box shadow">
          <div className="flex items-center gap-3">
            <img src={logo} alt="MediTrack" className="h-10 w-10" />
            <div>
            <h1 className="text-2xl font-semibold">Mandaq General Hospital</h1>
            <h2 className="text-sm font-semibold">Biomedical Engineering Department system</h2></div>
          </div>
          <p className="mt-3 text-sm opacity-80">Unified Hospital Platform for Medical Devices, Reports & Monitoring.</p>
          <div className="mt-6 h-2 w-32 bg-primary rounded-full" />
        </motion.div>
        <motion.form initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.45 }} onSubmit={onSubmit} className="card bg-base-100 shadow-xl">
          <div className="card-body gap-4">
            <h2 className="card-title">Sign in to your account</h2>
            {err && <div className="alert alert-error"><span>{err}</span></div>}

            <label className="form-control">
              <span className="label-text">Email</span>
              <div className="relative">
                <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-base-content/60"><Mail size={18} /></span>
                <input className="input input-bordered ps-10 w-full" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
              </div>
            </label>

            <label className="form-control">
              <span className="label-text">Password</span>
              <div className="relative">
                <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-base-content/60"><Lock size={18} /></span>
                <input className="input input-bordered ps-10 pe-10 w-full" type={showPass ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} required />
                <button type="button" aria-label="toggle password" onClick={() => setShowPass((s) => !s)} className="btn btn-ghost btn-xs absolute inset-y-0 right-2 my-auto">
                  {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </label>

            <div className="flex items-center justify-between text-sm">
              <div />
              <a className="link link-hover">Forgot password?</a>
            </div>

            <button className={`btn btn-primary ${submitting ? 'btn-disabled loading' : ''}`} disabled={submitting} type="submit">
              {submitting ? 'Signing in' : 'Sign In'}
            </button>
          </div>
        </motion.form>
      </div>
      <h1 className='text-center fixed bottom-21'>Designed & Reviewed by Eng. Mohammed Kamal</h1>
    </div>
  )
}
