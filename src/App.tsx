import './App.css'
import { AuthProvider } from './context/AuthContext'
import AppRoutes from './routes/AppRoutes'
import { useEffect, useState } from 'react'
import ErrorBanner from './components/common/ErrorBanner'

function App() {
  const [error, setError] = useState('')

  useEffect(() => {
    const shouldIgnore = (m: string) => {
      const mm = m.toLowerCase()
      if (mm.includes('readablestream') || mm.includes('getreader') || mm.includes('readablestreamdefaultreader')) return true
      return false
    }

    const onRejection = (ev: PromiseRejectionEvent) => {
      try {
        const reason = (ev && (ev.reason || ev.detail)) || ev
        const msg = typeof reason === 'string' ? reason : (reason && reason.message) || String(reason)
        if (shouldIgnore(msg)) return console.warn('Ignored internal stream error:', msg)
        if (msg.toLowerCase().includes('failed to fetch') || msg.toLowerCase().includes('network')) {
          setError('Network error: Failed to reach Firestore. Check your network, firewall, or Firebase configuration.')
        } else {
          setError(msg)
        }
      } catch (e) {
        setError('An unexpected error occurred')
      }
    }
    const onError = (ev: ErrorEvent) => {
      try {
        const msg = ev?.message || 'An unexpected error occurred'
        if (shouldIgnore(msg)) return console.warn('Ignored internal stream error:', msg)
        if (msg.toLowerCase().includes('failed to fetch') || msg.toLowerCase().includes('network')) {
          setError('Network error: Failed to reach Firestore. Check your network, firewall, or Firebase configuration.')
        } else {
          setError(msg)
        }
      } catch (e) {
        setError('An unexpected error occurred')
      }
    }
    window.addEventListener('unhandledrejection', onRejection as any)
    window.addEventListener('error', onError)
    return () => {
      window.removeEventListener('unhandledrejection', onRejection as any)
      window.removeEventListener('error', onError)
    }
  }, [])

  return (
    <AuthProvider>
      {error && <div className="p-4"><ErrorBanner message={error} /></div>}
      <AppRoutes />
    </AuthProvider>
  )
}

export default App
